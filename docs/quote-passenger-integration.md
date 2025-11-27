# Quote Passenger Integration

Documentation de la fonctionnalité d'intégration automatique des sélections de passagers dans les devis.

## Vue d'ensemble

Cette fonctionnalité permet de créer un devis (`Quote`) qui inclut automatiquement les vols et transferts sélectionnés avec leurs assignations de passagers. Les données sont snapshotées au moment de la création pour garder un historique immuable.

## Architecture

### Flux de données

```
ReservationForm
      │
      ├── passengerSelections (vols/transferts sélectionnés)
      ├── passengers (informations des passagers)
      │
      ▼
createQuoteAction
      │
      ▼
quoteService.createNewQuote()
      │
      ├── buildFlightSnapshot() - Crée un snapshot du vol
      ├── buildTransferSnapshot() - Crée un snapshot du transfert
      ├── enrichPassengerAssignments() - Enrichit avec les infos passagers
      │
      ▼
createQuoteWithProducts() (repository)
      │
      ├── Quote (devis principal)
      ├── QuotedFlight[] (vols avec assignations)
      └── QuotedTransfer[] (transferts avec assignations)
```

### Fichiers modifiés

| Fichier | Description |
|---------|-------------|
| `actions/quoteActions.ts` | Action serveur acceptant `passengerSelections` et `passengers` |
| `services/quote/quote.service.ts` | Logique métier de création avec snapshots |
| `repository/quote/mutations.ts` | Fonction `createQuoteWithProducts` transactionnelle |
| `types/quote.ts` | Types `FlightSnapshot`, `TransferSnapshot`, `QuotePassengerAssignment` |
| `components/Quote/QuoteList.tsx` | Affichage compact des devis avec détails |
| `components/Reservation/PassengerSelectionPanel.tsx` | Transmission du `flightSnapshot` |
| `types/reservation/passengerSelection.ts` | Type `FlightPassengerSelection` enrichi |

## Types clés

### FlightSnapshot

Snapshot immuable des données d'un vol au moment du devis :

```typescript
interface FlightSnapshot {
  flightNumber: string;
  airline: string;
  departureAirport: string;
  departureAirportName: string;
  arrivalAirport: string;
  arrivalAirportName: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  duration?: string;
  availableSeats?: number;
}
```

### TransferSnapshot

Snapshot immuable des données d'un transfert :

```typescript
interface TransferSnapshot {
  vehicleType: string;
  capacity: number;
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  departureTime?: string;
  arrivalTime?: string;
}
```

### QuotePassengerAssignment

Assignation d'un passager à un tarif dans le devis :

```typescript
interface QuotePassengerAssignment {
  // Identifiant du passager
  passengerType: "adult" | "child" | "baby";
  passengerIndex: number;

  // Infos personnelles (snapshot au moment du devis)
  firstName?: string;
  lastName?: string;
  age?: number;

  // Détails du siège/prix
  seatClass: string;
  category: string;
  ageTypeId: string;
  ageTypeLabel: string;
  price: number;
}
```

### FlightPassengerSelection

Structure enrichie avec le snapshot complet du vol :

```typescript
interface FlightPassengerSelection {
  flightId: string;
  direction: "aller" | "retour";
  assignments: PassengerSeatAssignment[];
  totalPrice: number;

  // Nouveau: Snapshot complet du vol pour création du devis
  flightSnapshot?: FlightSearchResult;

  // Infos pour affichage
  departureCity?: string;
  arrivalCity?: string;
  departureDate?: string;
}
```

## Service Layer

### quoteService.createNewQuote()

Le service orchestre la création du devis :

1. **Validation** : Vérifie qu'aucun devis n'est déjà accepté pour la réservation
2. **Transformation des vols** :
   - `buildFlightSnapshot()` : Convertit `FlightSearchResult` en `FlightSnapshot`
   - `enrichPassengerAssignments()` : Ajoute les informations personnelles des passagers
3. **Transformation des transferts** :
   - `buildTransferSnapshot()` : Convertit en `TransferSnapshot`
4. **Création transactionnelle** : Appelle `createQuoteWithProducts()` qui crée tout en une transaction
5. **Calcul du prix** : `calculateAndUpdateQuoteTotalPrice()` somme tous les produits

```typescript
// services/quote/quote.service.ts
async createNewQuote(data: CreateQuoteWithSelectionsInput): Promise<QuoteWithProducts> {
  const { passengerSelections, passengers, ...quoteData } = data;

  // Préparer les données des vols
  const quotedFlightsData = passengerSelections.flights.map((selection, index) => ({
    flightSnapshot: buildFlightSnapshot(selection),
    passengerAssignments: enrichPassengerAssignments(selection, passengers || []),
    agreedPrice: selection.totalPrice,
    direction: selection.direction,
    order: index,
  }));

  // Créer en transaction
  const quote = await createQuoteWithProducts({
    quoteData,
    quotedFlights: quotedFlightsData,
    quotedTransfers: quotedTransfersData,
  });

  // Recalculer le prix total
  await calculateAndUpdateQuoteTotalPrice(quote.id, data.organizationId);

  return fetchUpdatedQuote(quote.id, data.organizationId);
}
```

## Repository Layer

### createQuoteWithProducts()

Crée le devis et tous ses produits en une seule transaction Prisma :

```typescript
// repository/quote/mutations.ts
export const createQuoteWithProducts = async (
  data: CreateQuoteWithProductsInput
): Promise<QuoteWithProducts> => {
  return db.$transaction(async (tx) => {
    // 1. Créer le devis
    const quote = await tx.quote.create({ ... });

    // 2. Créer tous les vols
    const createdFlights = await Promise.all(
      quotedFlights.map((flight) =>
        tx.quotedFlight.create({
          data: {
            quoteId: quote.id,
            flightData: flight.flightSnapshot as Prisma.JsonObject,
            selectedSeats: flight.passengerAssignments as Prisma.JsonArray,
            price: flight.agreedPrice,
            direction: flight.direction,
            order: flight.order,
          },
        })
      )
    );

    // 3. Créer tous les transferts
    const createdTransfers = await Promise.all(
      quotedTransfers.map((transfer) => tx.quotedTransfer.create({ ... }))
    );

    return { ...quote, quotedFlights, quotedTransfers, quotedAccommodations: [] };
  });
};
```

## Affichage des devis

### QuoteList Component

Le composant `QuoteList` affiche les devis de manière compacte :

- **En-tête** : Numéro de devis, statut, prix total
- **Section expandable** avec :
  - Informations client (nom, email, téléphone)
  - Résumé des passagers (nombre par type avec noms)
  - Vols groupés par direction (Aller/Retour)
  - Transferts groupés par direction
  - Notes du devis

```tsx
// Parsing des données JSON stockées
const parseFlightData = (data: Prisma.JsonValue): FlightSnapshot | null => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (!obj.departureDate || !obj.departureAirport) return null;
  return obj as FlightSnapshot;
};

// Composant ligne de vol
const FlightLine = ({ flight }: { flight: QuotedFlight }) => {
  const flightData = parseFlightData(flight.flightData);
  const passengers = parsePassengerAssignments(flight.selectedSeats);

  return (
    <div className="py-2">
      <div className="flex items-center gap-2 text-sm">
        <Plane className="w-4 h-4 text-blue-500" />
        <span className="font-medium">
          {flightData.departureAirportName} → {flightData.arrivalAirportName}
        </span>
        <span className="text-gray-500">{formatShortDate(flightData.departureDate)}</span>
        <span className="ml-auto font-medium">{formatPrice(flight.price)}</span>
      </div>
      {passengers.length > 0 && (
        <div className="ml-6 mt-1 text-xs text-gray-600">
          {passengers.map((p, i) => (
            <span key={i}>
              {p.firstName} {p.lastName} ({p.ageTypeLabel}) {formatPrice(p.price)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
```

## Utilisation

### Création d'un devis depuis ReservationForm

```typescript
// components/Reservation/ReservationForm.tsx
const onSubmit = async () => {
  if (passengerSelections) {
    await createQuote({
      passengerSelections,  // Sélections de vols/transferts
      passengerData,        // Données legacy
      passengers,           // Infos passagers avec noms
    });
  }
};
```

### Transmission du snapshot depuis PassengerSelectionPanel

```typescript
// components/Reservation/PassengerSelectionPanel.tsx
const handleSave = () => {
  onSelectionChange({
    flightId,
    direction,
    assignments: assignmentsList,
    totalPrice,
    flightSnapshot,  // Nouveau: snapshot complet du vol
    departureCity,
    arrivalCity,
    departureDate,
  });
};
```

## Schéma de base de données

Les données sont stockées dans les tables existantes :

```prisma
model Quote {
  id            String   @id @default(cuid())
  reservationId String
  quoteNumber   Int
  status        QuoteStatus @default(DRAFT)
  totalPrice    Float?
  currency      String   @default("EUR")

  quotedFlights         QuotedFlight[]
  quotedTransfers       QuotedTransfer[]
  quotedAccommodations  QuotedAccommodation[]
}

model QuotedFlight {
  id            String   @id @default(cuid())
  quoteId       String
  flightData    Json     // FlightSnapshot
  selectedSeats Json     // QuotePassengerAssignment[]
  price         Float
  direction     String?  // "aller" | "retour"
  order         Int
}

model QuotedTransfer {
  id            String   @id @default(cuid())
  quoteId       String
  transferData  Json     // TransferSnapshot
  price         Float
  direction     String?
  order         Int
}
```

## Calcul du prix total

Le prix total du devis est calculé automatiquement :

```typescript
// repository/quote/mutations.ts
export const calculateAndUpdateQuoteTotalPrice = async (quoteId: string, organizationId: string) => {
  const quote = await db.quote.findFirst({
    where: { id: quoteId, reservation: { organizationId } },
    include: { quotedFlights: true, quotedTransfers: true, quotedAccommodations: true },
  });

  const flightsTotal = quote.quotedFlights.reduce((sum, f) => sum + f.price, 0);
  const transfersTotal = quote.quotedTransfers.reduce((sum, t) => sum + t.price, 0);
  const accommodationsTotal = quote.quotedAccommodations.reduce((sum, a) => sum + a.totalPrice, 0);

  const totalPrice = flightsTotal + transfersTotal + accommodationsTotal;

  return db.quote.update({
    where: { id: quoteId },
    data: { totalPrice },
  });
};
```

## Points d'attention

1. **Immutabilité des snapshots** : Les données sont figées au moment de la création du devis pour garder un historique même si le vol/transfert original est modifié.

2. **Transaction Prisma** : La création du devis et de ses produits se fait dans une transaction pour garantir la cohérence des données.

3. **Double cast pour JSON** : Le cast `as unknown as Prisma.JsonArray` est nécessaire car les types Prisma JSON ne sont pas directement compatibles avec nos types métier.

4. **Validation des données JSON** : Les fonctions `parseFlightData()` et `parseTransferData()` valident les champs obligatoires avant de retourner les objets typés.

5. **Enrichissement des passagers** : Les informations personnelles (nom, prénom, âge) sont ajoutées aux assignations via `enrichPassengerAssignments()` pour avoir un snapshot complet.
