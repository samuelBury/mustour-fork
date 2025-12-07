# Module Vol (Flight)

## 1. Vue d'ensemble

Le module Vol permet de gérer les vols aériens avec un système complet d'achat et d'allocation de sièges. C'est un module central qui peut être lié aux voyages (trips) et aux transferts.

### Fonctionnalités principales

- Création et édition de vols
- Gestion des escales (stopovers)
- Achat de sièges (seat purchases)
- Allocation des sièges aux agences (mode SALE et ALLOTMENT)
- Gestion des bagages
- Association aux voyages

---

## 2. Structure des données

### Modèle Prisma simplifié

```prisma
model Flight {
  id                String    @id @default(uuid())

  // Informations de départ
  departureCountry      String
  departureCity         String
  departureLocation     String    // Aéroport
  departureLocationIATA String?   // Code IATA
  departureTerminal     String?
  departureDate         String
  departureTime         String
  departureGateTime     String?
  departureGatePlace    String?

  // Informations d'arrivée
  arrivalCountry        String
  arrivalCity           String
  arrivalLocation       String
  arrivalLocationIATA   String?
  arrivalTerminal       String?
  arrivalDate           String
  arrivalTime           String

  // Informations générales
  transportNumber       String?   // Numéro de vol (ex: AF1234)
  transportCompany      String?   // Compagnie (ex: Air France)
  transportType         String?   // Type d'avion
  transportMode         TransportMode @default(FLIGHT)  // FLIGHT ou AUTOCAR
  totalSeats            Int?

  // Relations
  stopovers             FlightStopover[]
  transportClasses      FlightClass[]
  transportOptions      FlightOption[]
  seatPurchases         SeatPurchase[]
  transportAgencySeats  TransportAgencySeat[]
  flightAgencies        FlightAgency[]
  tripFlights           TripFlight[]
  tripTransfers         TripTransfer[]
  documents             Document[]

  organizationId        String
}

model SeatPurchase {
  id            String    @id @default(uuid())
  flightId      String
  category      String          // Classe de siège
  quantity      Int             // Nombre de sièges achetés
  purchaseCost  Float?          // Coût d'achat unitaire
  currency      String @default("EUR")

  flight        Flight @relation(...)
  baggages      SeatBaggage[]   // Configuration bagages
}

model TransportAgencySeat {
  id            String    @id @default(uuid())
  flightId      String?
  seatClass     String?
  category      String
  basePrice     Float           // Prix de base
  tax           Float           // Taxe aéroport
  sellingPrice  Float?          // Prix de vente
  quantityBase  Int             // Sièges garantis
  quantityMax   Int @default(0) // Sièges en option

  allocationType String?        // "sale" ou "allotment"
  groupName     String?         // Nom du bloc allotement
  ageTypeId     String?         // Lien vers type d'âge

  flight        Flight? @relation(...)
  baggages      SeatBaggage[]
}
```

### Modes d'allocation

```
┌─────────────────────────────────────────────────────────────────┐
│                        VOL AF1234                                │
│                   100 sièges au total                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ACHAT DE SIÈGES (SeatPurchase)                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Économique: 60 sièges à 150€                            │    │
│  │ Business: 20 sièges à 450€                              │    │
│  │ Total acheté: 80 sièges                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ALLOCATION (TransportAgencySeat)                               │
│  ┌─────────────────────────┐  ┌─────────────────────────┐      │
│  │     MODE SALE           │  │    MODE ALLOTMENT       │      │
│  │  (Vente directe)        │  │  (Blocs pré-réservés)   │      │
│  │                         │  │                         │      │
│  │  Adulte: 20 sièges      │  │  Agence A: 15 sièges    │      │
│  │  Enfant: 10 sièges      │  │  Agence B: 10 sièges    │      │
│  │  Bébé: 5 sièges         │  │  Agence C: 20 sièges    │      │
│  │  Total: 35              │  │  Total: 45              │      │
│  └─────────────────────────┘  └─────────────────────────┘      │
│                                                                  │
│  Total alloué: 80 sièges (ne peut pas dépasser l'achat)        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/Flight/CreateFlight/FlightForm.tsx` | Formulaire principal |
| `/components/Flight/CreateFlight/DepartureSection.tsx` | Section départ |
| `/components/Flight/CreateFlight/ArrivalSection.tsx` | Section arrivée |
| `/components/Flight/CreateFlight/StopoverSection.tsx` | Gestion des escales |
| `/components/Flight/CreateFlight/GeneralInfoSection.tsx` | Infos générales |
| `/components/Flight/CreateFlight/OptionsSection.tsx` | Options du vol |
| `/components/Flight/SeatManagement/index.tsx` | Gestion des sièges |
| `/components/Flight/SeatManagement/SaleManagement.tsx` | Mode SALE |
| `/components/Flight/SeatManagement/AllotmentManagement.tsx` | Mode ALLOTMENT |
| `/types/flight.ts` | Schémas de validation |
| `/actions/flight.actions.ts` | Server Actions |
| `/lib/services/flightServices/index.ts` | Service métier |
| `/repository/flight/queries.ts` | Requêtes base de données |

---

## 4. Formulaire

### 4.1 Structure du formulaire

Le formulaire vol est divisé en **2 onglets** :
- **Formulaire** : Informations du vol
- **Gestion des sièges** : Allocation (disponible après création)

### 4.2 Onglet "Formulaire"

**Sections :**

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECTION DÉPART                                │
│  - Pays, Ville, Aéroport (avec code IATA)                       │
│  - Terminal, Date, Heure                                         │
│  - Porte d'embarquement                                          │
├─────────────────────────────────────────────────────────────────┤
│                    SECTION ARRIVÉE                               │
│  - Pays, Ville, Aéroport (avec code IATA)                       │
│  - Terminal, Date, Heure                                         │
├─────────────────────────────────────────────────────────────────┤
│                    ESCALES (optionnel)                           │
│  - Même structure que départ/arrivée                             │
│  - Transfert de bagages (oui/non)                                │
├─────────────────────────────────────────────────────────────────┤
│                    INFOS GÉNÉRALES                               │
│  - Numéro de vol, Compagnie                                      │
│  - Type d'avion, Nombre total de sièges                          │
├─────────────────────────────────────────────────────────────────┤
│                    OPTIONS                                       │
│  - Options additionnelles (repas, assurance, etc.)               │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 Composant DepartureSection

```typescript
// /components/Flight/CreateFlight/DepartureSection.tsx
interface DepartureSectionProps {
  register: UseFormRegister<FlightFormData>;
  control: Control<FlightFormData>;
  errors: FieldErrors<FlightFormData>;
  documentsCount: number;
  onOpenDocumentsModal: () => void;
  transportType: TransportType;
}

// Champs requis pour un vol
const requiredFields = {
  departureCountry: "Le pays de départ est requis",
  departureCity: "La ville de départ est requise",
  departureLocation: "L'aéroport de départ est requis",
  departureDate: "La date de départ est requise",
  departureTime: "L'heure de départ est requise",
};
```

### 4.4 Gestion des escales (useFieldArray)

```typescript
// Utilisation de useFieldArray pour les escales dynamiques
const {
  fields: stopoverFields,
  append: appendStopover,
  remove: removeStopover,
} = useFieldArray({
  control,
  name: "stopovers",
});

// Ajout d'une escale
const handleAddStopover = () => {
  appendStopover({
    departureCountry: "",
    departureCity: "",
    departureLocation: "",
    departureDate: "",
    departureTime: "",
    arrivalCountry: "",
    arrivalCity: "",
    arrivalLocation: "",
    arrivalDate: "",
    arrivalTime: "",
    hasBaggageTransfer: true,
  });
};

// Validation des dates d'escale
const validateStopoverDates = (index: number) => {
  const values = getValues();
  const stopover = values.stopovers?.[index];

  const flightDepartureDate = new Date(`${values.departureDate}T${values.departureTime}`);
  const flightArrivalDate = new Date(`${values.arrivalDate}T${values.arrivalTime}`);
  const stopoverArrivalDate = new Date(`${stopover.arrivalDate}T${stopover.arrivalTime}`);

  // L'escale doit être entre le départ et l'arrivée du vol
  if (stopoverArrivalDate < flightDepartureDate) {
    return { isValid: false, errorMessage: "L'escale doit être après le départ" };
  }
  if (stopoverArrivalDate > flightArrivalDate) {
    return { isValid: false, errorMessage: "L'escale doit être avant l'arrivée" };
  }

  return { isValid: true };
};
```

### 4.5 Gestion des sièges

**Onglet disponible après création du vol**

Le composant `SeatManagement` gère :

1. **Achat de sièges (SeatPurchase)**
   - Nombre de sièges par classe
   - Prix d'achat
   - Configuration bagages

2. **Allocation SALE**
   - Vente directe par type d'âge (adulte, enfant, bébé)
   - Prix de vente, taxe

3. **Allocation ALLOTMENT**
   - Blocs pré-réservés par agence
   - Gestion des quantités garanties et optionnelles

---

## 5. Validation

### 5.1 Validation Frontend (Zod)

**Fichier :** `/types/flight.ts`

```typescript
// Schéma de base sans refinements
export const flightRaw = z.object({
  // Informations de départ
  departureCountry: z.string().optional(),
  departureCity: z.string().optional(),
  departureLocation: z.string().optional(),
  departureDate: z.string().optional(),
  departureTime: z.string().optional(),

  // Informations d'arrivée
  arrivalCountry: z.string().optional(),
  arrivalCity: z.string().optional(),
  arrivalLocation: z.string().optional(),
  arrivalDate: z.string().optional(),
  arrivalTime: z.string().optional(),

  // Infos générales
  transportNumber: z.string().optional(),
  transportCompany: z.string().optional(),
  transportMode: z.enum(["FLIGHT", "AUTOCAR", "flight", "autocar"]).default("FLIGHT"),
  totalSeats: z.coerce.number().optional(),

  // Relations
  stopovers: z.array(flightStopoverSchema).optional().default([]),
  transportOptions: z.array(transportOptionSchema).optional(),
  seatPurchases: z.array(seatPurchaseItemSchema).optional(),
  transportAgencySeats: z.array(transportAgencySeatSchema).optional().default([]),
});

// Schéma avec toutes les validations
export const flightSchema = flightRaw
  // 1. Validation: arrivée après départ
  .refine(
    (data) => {
      const arrivalDate = new Date(`${data.arrivalDate}T${data.arrivalTime || "00:00"}`);
      const departureDate = new Date(`${data.departureDate}T${data.departureTime || "00:00"}`);
      return arrivalDate > departureDate;
    },
    {
      message: "La date d'arrivée doit être postérieure à la date de départ",
      path: ["arrivalDate"],
    }
  )
  // 2. Validation des escales
  .superRefine((data, ctx) => {
    if (!data.stopovers || data.stopovers.length === 0) return;

    const flightDepartureDate = new Date(`${data.departureDate}T${data.departureTime}`);
    const flightArrivalDate = new Date(`${data.arrivalDate}T${data.arrivalTime}`);

    data.stopovers.forEach((stopover, index) => {
      const stopoverArrivalDate = new Date(`${stopover.arrivalDate}T${stopover.arrivalTime}`);

      if (stopoverArrivalDate < flightDepartureDate || stopoverArrivalDate > flightArrivalDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'escale doit être comprise entre le départ et l'arrivée du vol",
          path: ["stopovers", index, "arrivalDate"],
        });
      }
    });
  })
  // 3. Validation des sièges
  .superRefine((data, ctx) => {
    const totalPurchasedSeats = data.seatPurchases?.reduce(
      (sum, purchase) => sum + Number(purchase.quantity || 0),
      0
    ) || 0;

    const totalAllocatedSeats = data.transportAgencySeats?.reduce(
      (sum, seat) => sum + Number(seat.quantityBase || 0),
      0
    ) || 0;

    // Les sièges alloués ne peuvent pas dépasser les sièges achetés
    if (totalAllocatedSeats > totalPurchasedSeats) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sièges alloués (${totalAllocatedSeats}) > Sièges achetés (${totalPurchasedSeats})`,
        path: ["transportAgencySeats"],
      });
    }

    // Les sièges achetés ne peuvent pas dépasser la capacité du vol
    if (data.totalSeats && totalPurchasedSeats > data.totalSeats) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Les sièges achetés dépassent la capacité du vol",
        path: ["seatPurchases"],
      });
    }
  })
  // 4. Validation conditionnelle selon le mode de transport
  .superRefine((data, ctx) => {
    const mode = (data.transportMode || "flight").toLowerCase();

    if (mode === "flight") {
      // Champs requis pour un vol
      if (!data.departureCountry) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le pays de départ est requis pour un vol",
          path: ["departureCountry"],
        });
      }
      if (!data.transportCompany) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La compagnie aérienne est requise",
          path: ["transportCompany"],
        });
      }
      // ... autres validations
    }
  });
```

### 5.2 Schéma d'allocation de siège

```typescript
export const transportAgencySeatSchema = z.object({
  id: z.string().optional(),
  ageTypeId: z.string().optional().nullable(),
  isAllAges: z.boolean().default(false),
  seatClass: z.string().optional().nullable(),
  category: z.string(),  // Classe de siège

  // Prix
  basePrice: z.coerce.number().min(0, "Le prix ne peut pas être négatif"),
  tax: z.coerce.number().min(0, "La taxe ne peut pas être négative"),
  sellingPrice: z.coerce.number().min(0).optional(),

  // Quantités
  quantityBase: z.coerce.number().min(1, "Au moins un siège doit être attribué"),
  quantityMax: z.coerce.number().min(0).optional().default(0),

  // Bagages
  baggages: z.array(seatBaggageSchema).default([]),

  currency: z.string().default("EUR"),
});
```

---

## 6. Flux de données complet

### Création d'un vol

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit FlightForm.tsx                                          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REACT HOOK FORM                                │
│  const form = useForm<FlightFormData>({                         │
│    resolver: zodResolver(flightSchema)  ◄── Validation          │
│  });                                                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │ handleFormSubmit(data)
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      onSubmit(data)                              │
│  Callback passé en props au composant                            │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│             SERVER ACTION createFlight()                         │
│  /actions/flight.actions.ts                                      │
│                                                                  │
│  1. flightService.createFlight(data)                            │
│  2. documentService.uploadDocuments() si documents               │
│  3. tripLinkingService.linkFlightToTrip() si tripId             │
│  4. revalidatePath("/dashboard/flight")                         │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              flightService.createFlight()                        │
│  /lib/services/flightServices/index.ts                           │
│                                                                  │
│  db.$transaction([                                               │
│    // 1. Créer le vol                                           │
│    db.flight.create({ data: flightData })                       │
│                                                                  │
│    // 2. Créer les classes                                      │
│    db.flightClass.createMany({ data: classesData })             │
│                                                                  │
│    // 3. Créer les options                                      │
│    db.flightOption.createMany({ data: optionsData })            │
│                                                                  │
│    // 4. Créer les escales                                      │
│    db.flightStopover.createMany({ data: stopoversData })        │
│                                                                  │
│    // 5. Créer les achats de sièges                             │
│    db.seatPurchase.createMany({ data: purchasesData })          │
│  ])                                                              │
└─────────────────────────────────────────────────────────────────┘
```

### Mise à jour des sièges uniquement

```
┌─────────────────────────────────────────────────────────────────┐
│                 SeatManagement Component                         │
│  Modification des allocations de sièges                          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│           SERVER ACTION updateFlightSeats()                      │
│  /actions/flight.actions.ts                                      │
│                                                                  │
│  updateFlightSeats(flightId, {                                  │
│    seatPurchases,                                                │
│    transportAgencySeats,      // Mode SALE                       │
│    allotmentAgencies,         // Mode ALLOTMENT                  │
│  })                                                              │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│        flightService.updateFlightSeatsOnly()                     │
│                                                                  │
│  // Supprime les anciennes allocations                          │
│  // Crée les nouvelles                                           │
│  // Tout dans une transaction                                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. Modes d'allocation expliqués

### 7.1 Mode SALE (Vente directe)

Les sièges sont vendus directement, généralement par type d'âge :

```typescript
// Exemple de configuration SALE
const saleSeats = [
  {
    category: "Économique",
    ageTypeId: "adult-uuid",
    basePrice: 150,
    tax: 50,
    sellingPrice: 200,
    quantityBase: 30,
    quantityMax: 0,
  },
  {
    category: "Économique",
    ageTypeId: "child-uuid",
    basePrice: 100,
    tax: 30,
    sellingPrice: 130,
    quantityBase: 10,
    quantityMax: 5,  // 5 sièges en option
  },
];
```

### 7.2 Mode ALLOTMENT (Blocs pré-réservés)

Les sièges sont pré-réservés pour des agences partenaires :

```typescript
// Exemple de configuration ALLOTMENT
const allotmentAgencies = [
  {
    agencyName: "Agence Voyages Plus",
    responsibleName: "Jean Dupont",
    totalSeats: 20,
    hasAccess: true,  // Accès au système
    transportAgencySeats: [
      {
        category: "Économique",
        basePrice: 140,
        tax: 50,
        quantityBase: 15,  // 15 sièges garantis
        quantityMax: 5,    // 5 en option
      },
    ],
  },
];
```

### 7.3 Calcul des sièges restants

```typescript
// Logique de calcul
const totalPurchased = seatPurchases.reduce((sum, p) => sum + p.quantity, 0);
const saleAllocated = transportAgencySeats.reduce((sum, s) => sum + s.quantityBase, 0);
const allotmentAllocated = allotmentAgencies.reduce(
  (sum, agency) => sum + agency.transportAgencySeats.reduce(
    (s, seat) => s + seat.quantityBase, 0
  ), 0
);

const totalAllocated = saleAllocated + allotmentAllocated;
const remaining = totalPurchased - totalAllocated;

// Validation: remaining >= 0
```

---

## 8. Points d'attention

### Erreurs courantes

1. **Dates incohérentes**
   ```typescript
   // ERREUR: Arrivée avant départ
   {
     departureDate: "2024-06-15",
     departureTime: "14:00",
     arrivalDate: "2024-06-15",  // Même jour
     arrivalTime: "10:00",       // Mais avant!
   }

   // Le schéma Zod rejette automatiquement
   ```

2. **Dépassement de sièges**
   ```typescript
   // ERREUR: Plus de sièges alloués qu'achetés
   {
     seatPurchases: [{ quantity: 50 }],              // 50 achetés
     transportAgencySeats: [{ quantityBase: 60 }],   // 60 alloués!
   }
   ```

3. **Escales hors plage**
   ```typescript
   // ERREUR: Escale après l'arrivée du vol
   {
     departureDate: "2024-06-15",
     arrivalDate: "2024-06-15",
     stopovers: [{
       arrivalDate: "2024-06-16",  // Après l'arrivée!
     }]
   }
   ```

### Bonnes pratiques

1. **Toujours valider les dates côté composant**
   ```typescript
   const validateStopoverDates = (index: number) => {
     // Validation avant soumission
   };
   ```

2. **Utiliser les Server Actions**
   ```typescript
   // Préférer les actions aux appels API directs
   import { createFlight } from "@/actions/flight.actions";

   const result = await createFlight(data, tripId, direction);
   if (result.success) {
     // Succès
   }
   ```

3. **Gérer les erreurs de formulaire**
   ```typescript
   form.handleSubmit(
     (data) => handleFormSubmit(data),
     (errors) => {
       // Afficher les erreurs à l'utilisateur
       const messages = Object.values(errors).map(e => e.message).join("\n");
       toast({ title: "Erreurs", description: messages, status: "error" });
     }
   );
   ```

---

## 9. Lien avec les autres modules

### Avec le module Trip

```typescript
// Créer un vol lié à un trip
const result = await createFlight(flightData, tripId, "aller");

// Le service gère automatiquement le lien
// tripLinkingService.linkFlightToTrip({ flightId, tripId, direction })
```

### Avec le module Autocar

Le module Autocar **réutilise** le même formulaire avec `transportMode: "AUTOCAR"` :

```typescript
// Dans le formulaire
<FlightForm
  transportType="autocar"  // Change le mode
  // ...
/>

// Le schéma Zod adapte la validation selon le mode
```

---

## 10. Exemple de code complet

### Création d'un vol minimal

```typescript
// Page de création
import FlightForm from "@/components/Flight/CreateFlight/FlightForm";
import { createFlight, updateFlight } from "@/actions/flight.actions";

export default function CreateFlightPage() {
  const handleSubmit = async (data: FlightFormData, documentsToDelete: string[]) => {
    const result = await createFlight(data);
    return {
      success: result.success,
      error: result.error,
      flight: data,
    };
  };

  return (
    <FlightForm
      onSubmit={handleSubmit}
      transportType="flight"
    />
  );
}
```

### Édition d'un vol existant

```typescript
// Page d'édition
export default async function EditFlightPage({ params }: { params: { id: string } }) {
  const flight = await getFlightById(params.id, "FLIGHT");

  const handleSubmit = async (data: FlightFormData, documentsToDelete: string[]) => {
    return await updateFlight(params.id, data, documentsToDelete);
  };

  return (
    <FlightForm
      initialData={flight}
      onSubmit={handleSubmit}
      isEdit={true}
      transportType="flight"
    />
  );
}
```

---

## 11. Debugging du module Vol

### 11.1 Fichiers clés à vérifier

| Fichier | Quand le consulter |
|---------|-------------------|
| `/components/Flight/CreateFlight/FlightForm.tsx` | Problèmes de formulaire principal |
| `/components/Flight/SeatManagement/index.tsx` | Problèmes de gestion des sièges |
| `/components/Flight/StopoverSection.tsx` | Problèmes d'escales |
| `/actions/flight.actions.ts` | Erreurs de création/mise à jour |
| `/lib/services/flightServices/index.ts` | Logique métier |
| `/types/flight.ts` | Schéma de validation (refine, superRefine) |

### 11.2 Erreurs courantes et solutions

| Erreur | Cause probable | Solution |
|--------|----------------|----------|
| "La date d'arrivée doit être postérieure" | Arrivée avant départ | Vérifier dates ET heures |
| "Sièges alloués > Sièges achetés" | Total allocation dépasse achat | Recalculer les totaux |
| "Compagnie aérienne requise" | transportCompany vide en mode flight | Remplir le champ compagnie |
| "Escale hors plage de dates" | Date escale hors départ/arrivée | Ajuster les dates d'escale |

### 11.3 Debug des validations Zod (refine)

```typescript
import { flightSchema } from "@/types/flight";

// Tester la validation complète
const testData = {
  departureDate: "2024-06-15",
  departureTime: "14:00",
  arrivalDate: "2024-06-15",
  arrivalTime: "18:00",
  transportCompany: "Air France",
  seatPurchases: [{ quantity: 50 }],
  transportAgencySeats: [{ quantityBase: 30 }],
  // ...
};

const result = flightSchema.safeParse(testData);

if (!result.success) {
  // Afficher chaque erreur avec son chemin
  result.error.issues.forEach(issue => {
    console.log('[Vol Validation]', {
      path: issue.path.join('.'),
      code: issue.code,
      message: issue.message
    });
  });
}
```

### 11.4 Debug des calculs de sièges

```typescript
// Ajouter dans SeatManagement pour debugger
const debugSeatCalculations = () => {
  const purchased = seatPurchases.reduce((sum, p) => sum + Number(p.quantity), 0);
  const allocated = transportAgencySeats.reduce((sum, s) => sum + Number(s.quantityBase), 0);
  const allotment = allotmentAgencies?.reduce(
    (sum, a) => sum + a.transportAgencySeats.reduce((s, seat) => s + seat.quantityBase, 0),
    0
  ) || 0;

  console.log('[Seats]', {
    purchased,
    allocated,
    allotment,
    remaining: purchased - allocated - allotment,
    isValid: purchased >= allocated + allotment
  });
};
```

### 11.5 Tracer le flux de création

```typescript
// Dans flight.actions.ts
export async function createFlight(data, tripId?, direction?) {
  console.log('[createFlight] Input:', {
    departureCity: data.departureCity,
    arrivalCity: data.arrivalCity,
    tripId,
    direction
  });

  try {
    const flight = await flightService.createFlight(data);
    console.log('[createFlight] Created:', flight.id);

    if (tripId) {
      console.log('[createFlight] Linking to trip...');
      const linkResult = await tripLinkingService.linkFlightToTrip({
        flightId: flight.id,
        tripId,
        direction: direction || "aller"
      });
      console.log('[createFlight] Link result:', linkResult);
    }

    return { success: true, flightId: flight.id };
  } catch (error) {
    console.log('[createFlight] Error:', error);
    return { success: false, error: "Erreur" };
  }
}
```

### 11.6 Vérifier les escales

```typescript
// Debug des dates d'escales
const debugStopovers = (data) => {
  const departure = new Date(`${data.departureDate}T${data.departureTime}`);
  const arrival = new Date(`${data.arrivalDate}T${data.arrivalTime}`);

  console.log('[Stopovers] Flight range:', { departure, arrival });

  data.stopovers?.forEach((stopover, index) => {
    const stopArrival = new Date(`${stopover.arrivalDate}T${stopover.arrivalTime}`);
    const stopDeparture = new Date(`${stopover.departureDate}T${stopover.departureTime}`);

    const isValid = stopArrival > departure && stopDeparture < arrival;

    console.log(`[Stopovers] #${index}:`, {
      arrivalAt: stopArrival,
      departureAt: stopDeparture,
      isWithinRange: isValid
    });
  });
};
```
