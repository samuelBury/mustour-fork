# Module Trip (Voyage)

## 1. Vue d'ensemble

Le module Trip est le **module central** de Mustour. Il permet d'assembler tous les autres modules (vols, autocars, hébergements) en un **voyage complet**. Il inclut un **organigramme visuel** pour construire les voyages de manière intuitive.

### Fonctionnalités principales

- Création et édition de voyages
- **Organigramme visuel** : Interface drag-and-drop
- Association de vols, transferts et hébergements
- Gestion des directions (aller/retour)
- **Produits temporaires** : Planification avant création
- Regroupement automatique des transferts
- Documents et photos

---

## 2. Concepts clés

### 2.1 L'Organigramme

L'organigramme est une **interface visuelle** permettant de construire un voyage :

```
┌─────────────────────────────────────────────────────────────────┐
│                      VOYAGE "Tunisie 2024"                       │
│                    15/06/2024 - 22/06/2024                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ALLER                                                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ ✈️ VOL AF1234 Paris → Tunis                              │   │
│  │    15/06/2024 10:00 - 12:30                               │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 🚌 TRANSFERT Aéroport → Hôtel                             │   │
│  │    15/06/2024 13:00 - 14:00                               │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  HÉBERGEMENT                                                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 🏨 HOTEL Paradis Beach                                    │   │
│  │    15/06 - 22/06 | Période: Haute saison                  │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  RETOUR                                                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 🚌 TRANSFERT Hôtel → Aéroport                             │   │
│  │    22/06/2024 08:00 - 09:00                               │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ ✈️ VOL AF1235 Tunis → Paris                              │   │
│  │    22/06/2024 10:00 - 12:30                               │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Types de composants

| Section | Types | Description |
|---------|-------|-------------|
| **Transport** | Vol, Autocar | Moyen de transport principal |
| **Transfert** | Autocar | Liaison aéroport/gare ↔ hôtel |
| **Hébergement** | Hôtel | Logement avec période tarifaire |
| **Restauration** | Standard, Premium | À venir |
| **Activités** | Visite, Shopping, Sport | À venir |
| **Autre** | Excursion | À venir |

### 2.3 Directions

Chaque composant a une **direction** :

- **Aller** : Du point de départ vers la destination
- **Retour** : De la destination vers le point de départ

---

## 3. Structure des données

### Modèle Prisma simplifié

```prisma
model Trip {
  id              String    @id @default(uuid())
  code            String?                       // Code voyage
  name            String                        // Nom du voyage (requis)
  startDate       DateTime                      // Date de départ (requis)
  endDate         DateTime                      // Date de retour (requis)

  // Informations
  responsibleName String?                       // Responsable
  responsibleType String?
  companyName     String?
  currency        String    @default("EUR")

  // Destination
  country         String?
  city            String?
  category        String?
  type            String?

  // Hébergement par défaut
  hostingType     String?
  hostingName     String?

  // Autres
  information     String?
  photo           String?

  // Produits temporaires (JSON)
  temporaryProducts Json?

  // Relations
  flights         TripFlight[]
  transfers       TripTransfer[]
  accommodations  TripAccommodation[]
  documents       Document[]

  organizationId  String
}

model TripFlight {
  id              String    @id @default(uuid())
  tripId          String
  flightId        String
  direction       Json                          // { aller: true, retour: false }
  order           Int       @default(0)

  trip            Trip      @relation(...)
  flight          Flight    @relation(...)
}

model TripTransfer {
  id              String    @id @default(uuid())
  tripId          String
  transfertId     String
  linkedFlightId  String?                       // Vol auquel ce transfert est lié
  direction       Json
  order           Int       @default(0)

  trip            Trip      @relation(...)
  flight          Flight    @relation(...)      // Le transfert est un autocar
}

model TripAccommodation {
  id              String    @id @default(uuid())
  tripId          String
  hostingId       String
  pricingPeriodId String?                       // Période tarifaire sélectionnée
  order           Int       @default(0)

  // Pricing partiel par sous-périodes
  partialPricings TripAccommodationPartialPricing[]

  trip            Trip      @relation(...)
  hosting         Hosting   @relation(...)
  pricingPeriod   PricingPeriod? @relation(...)
}
```

---

## 4. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/Trip/index.tsx` | Composant principal du voyage |
| `/components/Trip/TripOrganigramme.tsx` | Interface organigramme |
| `/components/Trip/ProductSelectorModal/index.tsx` | Sélection de produits |
| `/components/Trip/SelectedItemsList/index.tsx` | Liste des éléments |
| `/hooks/organigram/useTrip.ts` | Hook de gestion du formulaire |
| `/hooks/organigram/useOrganigramme.ts` | État de l'organigramme |
| `/hooks/organigram/useOrganigrammeWithTemporary.ts` | Fusion produits réels/temporaires |
| `/types/trip.ts` | Types et validation |
| `/services/trip/trip.service.ts` | Logique métier |
| `/repository/trip/queries.ts` | Requêtes |
| `/repository/trip/mutations.ts` | Mutations |
| `/actions/tripActions.ts` | Server Actions |

---

## 5. Formulaire et Organigramme

### 5.1 Structure du formulaire

```
┌─────────────────────────────────────────────────────────────────┐
│                    INFORMATIONS DU VOYAGE                        │
│  - Nom (requis), Code                                            │
│  - Date de départ, Date de retour (requis)                       │
│  - Responsable, Société                                          │
│  - Pays, Ville                                                   │
│  - Photo du voyage                                               │
├─────────────────────────────────────────────────────────────────┤
│                       ORGANIGRAMME                               │
│                                                                  │
│  [+ Transport] [+ Transfert] [+ Hébergement] [+ Autre]          │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                  LISTE DES ÉLÉMENTS                      │   │
│  │  (drag-and-drop pour réorganiser)                        │   │
│  └──────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                        DOCUMENTS                                 │
│  - Upload de documents                                           │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Flux d'ajout d'un composant

```
┌─────────────────────────────────────────────────────────────────┐
│  1. Clic sur [+ Transport]                                       │
│                                                                  │
│     ┌─────────────────────────────────────────────────────┐    │
│     │        ProductSelectorModal                          │    │
│     │  ┌─────────────┐  ┌─────────────┐                  │    │
│     │  │    Vol      │  │   Autocar   │                  │    │
│     │  │   (défaut)  │  │             │                  │    │
│     │  └─────────────┘  └─────────────┘                  │    │
│     └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. Sélection "Vol" → OrganigrammeModal                          │
│                                                                  │
│     ┌─────────────────────────────────────────────────────┐    │
│     │          ItemSearchPanel                             │    │
│     │  Recherche: [_____________]                         │    │
│     │  Filtres: Départ, Arrivée, Date...                  │    │
│     │                                                      │    │
│     │  Résultats:                                          │    │
│     │  [ ] AF1234 Paris→Tunis 15/06                       │    │
│     │  [ ] AF5678 Paris→Tunis 15/06                       │    │
│     │                                                      │    │
│     │  [Créer temporaire] [Sélectionner]                  │    │
│     └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. Vol ajouté à la liste                                        │
│                                                                  │
│     SelectedItemsList:                                           │
│     ┌──────────────────────────────────────────────────────┐   │
│     │ ✈️ AF1234 Paris→Tunis 15/06  [🔗] [🗑️]               │   │
│     └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 6. Validation

### 6.1 Validation Frontend (Zod)

**Fichier :** `/types/trip.ts`

```typescript
// Schéma du voyage de base
export const TripSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().optional().nullish(),
  name: z.string().min(1, "Le nom est requis"),
  responsibleName: z.string().optional().nullish(),
  responsibleType: z.string().optional().nullish(),
  companyName: z.string().optional().nullish(),
  currency: z.string().default("EUR"),
  country: z.string().optional().nullish(),
  city: z.string().optional().nullish(),
  category: z.string().optional().nullish(),
  type: z.string().optional().nullish(),
  hostingType: z.string().optional().nullish(),
  hostingName: z.string().optional().nullish(),
  information: z.string().optional().nullish(),
  photo: z.string().optional().nullish(),

  // Dates avec validation
  startDate: z.preprocess(
    (arg) => {
      if (arg === null || arg === undefined || arg === "") return undefined;
      if (arg instanceof Date) return arg;
      if (typeof arg === "string") {
        const date = new Date(arg);
        return isNaN(date.getTime()) ? undefined : date;
      }
      return arg;
    },
    z.date({ required_error: "La date de départ est requise" })
  ),
  endDate: z.preprocess(
    // Même logique
    z.date({ required_error: "La date d'arrivée est requise" })
  ),
})
// Validation: endDate > startDate
.refine((data) => data.startDate < data.endDate, {
  path: ["endDate"],
  message: "La date d'arrivée doit être supérieure à la date de départ",
});

// Schéma pour les vols du voyage
export const TripFlightSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  flightId: z.string().uuid().optional(),
  direction: z.object({
    aller: z.boolean().optional(),
    retour: z.boolean().optional(),
  }).optional(),
  order: z.number().default(0),
});

// Schéma pour les transferts
export const TripTransferSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  transfertId: z.string().uuid().optional(),
  linkedFlightId: z.string().uuid().optional().nullable(),
  direction: z.object({
    aller: z.boolean(),
    retour: z.boolean(),
  }).default({ aller: true, retour: false }),
  order: z.number().default(0),
});

// Schéma pour les hébergements
export const TripAccommodationSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  hostingId: z.string().uuid().optional(),
  pricingPeriodId: z.string().optional().nullable(),
  order: z.number().default(0),
  partialPricings: z.array(z.object({
    id: z.string().optional(),
    subPeriodId: z.string().optional(),
    isPartial: z.boolean().optional(),
  })).optional(),
});

// Schéma complet du formulaire
export const TripFormSchema = z.object({
  trip: TripSchema,
  flights: z.array(TripFlightSchema),
  transfers: z.array(TripTransferSchema),
  accommodations: z.array(TripAccommodationSchema),
  documents: z.array(documentSchema).optional(),
});

export type TripFormData = z.infer<typeof TripFormSchema>;
```

---

## 7. Système de produits temporaires

### 7.1 Concept

Les **produits temporaires** permettent de planifier un voyage **avant** que tous les produits (vols, hôtels) n'existent dans le système.

```
┌─────────────────────────────────────────────────────────────────┐
│                   PRODUITS TEMPORAIRES                           │
│                                                                  │
│  Problème: Je veux planifier un voyage mais le vol n'existe pas │
│            encore dans le système                                │
│                                                                  │
│  Solution: Créer un "produit temporaire" avec les critères      │
│            souhaités, puis le remplacer par le vrai produit     │
│            une fois créé                                         │
└─────────────────────────────────────────────────────────────────┘
```

### 7.2 Flux de création

```
┌───────────────────────────────────────────────────────────────────┐
│  1. Recherche d'un vol                                            │
│     → Pas de résultat correspondant                               │
│     → Clic sur [Créer temporaire]                                 │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────┐
│  2. Création du produit temporaire                                │
│                                                                   │
│  {                                                                │
│    id: "temp-transport-abc123",                                   │
│    productType: "flight",                                         │
│    searchData: {                                                  │
│      departureCity: "Paris",                                      │
│      arrivalCity: "Tunis",                                        │
│      departureDate: "2024-06-15",                                 │
│    },                                                             │
│    direction: "aller",                                            │
│    order: 1,                                                      │
│  }                                                                │
│                                                                   │
│  → Stocké dans Trip.temporaryProducts (JSON)                      │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────┐
│  3. Affichage dans la liste                                       │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ ✈️ Paris → Tunis 15/06                                      │  │
│  │    [TEMPORAIRE]                                             │  │
│  │    Opacité 50%, icône orange d'édition                      │  │
│  └────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────┐
│  4. Plus tard: Finalisation                                       │
│                                                                   │
│  → Clic sur l'icône orange                                        │
│  → Réouverture du formulaire de recherche pré-rempli              │
│  → Création du vrai vol                                           │
│  → Remplacement automatique du temporaire                         │
└───────────────────────────────────────────────────────────────────┘
```

### 7.3 Structure des données temporaires

```typescript
// Type d'un produit temporaire
interface TemporaryProduct {
  id: string;                    // "temp-{section}-{uuid}"
  productType: "flight" | "autocar" | "hosting";
  searchData: Record<string, string | number | boolean>;  // Critères de recherche
  direction?: "aller" | "retour";
  order: number;
  createdAt: string;
}

// Collection dans le Trip
interface TemporaryProductsCollection {
  flights: TemporaryProduct[];
  transfers: TemporaryProduct[];
  accommodations: TemporaryProduct[];
}

// Stockage en base (JSON dans Trip)
model Trip {
  temporaryProducts Json?  // TemporaryProductsCollection
}
```

### 7.4 Indicateurs visuels

| Type | Opacité | Icône d'édition | Lien externe |
|------|---------|-----------------|--------------|
| Produit réel | 100% | Bleu | Oui |
| Produit temporaire | 50% | Orange | Non |

---

## 8. Hooks principaux

### 8.1 useTrip

Gère le formulaire du voyage avec React Hook Form :

```typescript
// /hooks/organigram/useTrip.ts
export function useTrip(tripId?: string) {
  const form = useForm<TripFormData>({
    resolver: zodResolver(TripFormSchema),
    defaultValues: {
      trip: { name: "", currency: "EUR" },
      flights: [],
      transfers: [],
      accommodations: [],
    },
  });

  const onSubmit = async (data: TripFormDataWithPhoto) => {
    if (tripId) {
      await updateTrip(tripId, data);
    } else {
      await createTrip(data);
    }
  };

  return { form, onSubmit, isLoading };
}
```

### 8.2 useOrganigramme

Gère l'état de l'organigramme (sélection, ordre) :

```typescript
// /hooks/organigram/useOrganigramme.ts
export function useOrganigramme(initialTripData?: TripFormData) {
  // État des éléments par section
  const [selectedItems, setSelectedItems] = useState<
    Record<OrganigrammeSection, OrganigrammeItem[]>
  >({
    transport: initialTripData?.flights || [],
    transfert: initialTripData?.transfers || [],
    hebergement: initialTripData?.accommodations || [],
    restaurations: [],
    activites: [],
    other: [],
  });

  // Ordre global des éléments
  const [globalOrder, setGlobalOrder] = useState<string[]>([]);

  // Direction actuelle (aller/retour)
  const [direction, setDirection] = useState({ aller: true, retour: false });

  // Fonctions
  const addItem = (section: OrganigrammeSection, item: OrganigrammeItem) => {...};
  const removeItem = (section: OrganigrammeSection, itemId: string) => {...};
  const updateOrder = (newOrder: string[]) => {...};

  return {
    selectedItems,
    direction,
    addItem,
    removeItem,
    updateOrder,
    // ...
  };
}
```

### 8.3 useOrganigrammeWithTemporary

Fusionne les produits réels et temporaires :

```typescript
// /hooks/organigram/useOrganigrammeWithTemporary.ts
export function useOrganigrammeWithTemporary(tripId: string) {
  // Récupère les produits réels
  const { data: tripData } = useSWR(`/api/trips/${tripId}`);

  // Parse les produits temporaires du JSON
  const temporaryProducts = useMemo(() => {
    if (!tripData?.temporaryProducts) return { flights: [], transfers: [], accommodations: [] };
    return JSON.parse(tripData.temporaryProducts);
  }, [tripData]);

  // Fusionne et marque les temporaires
  const mergedItems = useMemo(() => {
    const realFlights = tripData?.flights || [];
    const tempFlights = temporaryProducts.flights.map(temp => ({
      ...temp,
      isTemporary: true,
      temporaryData: temp.searchData,
    }));

    return {
      transport: [...realFlights, ...tempFlights],
      // ... autres sections
    };
  }, [tripData, temporaryProducts]);

  return { mergedItems };
}
```

---

## 9. Flux de données complet

### Création d'un voyage

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  1. Remplit les infos du voyage (nom, dates)                     │
│  2. Ajoute des composants via l'organigramme                     │
│  3. Clique sur "Enregistrer"                                     │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   useTrip.onSubmit()                             │
│                                                                  │
│  Prépare TripFormDataWithPhoto:                                  │
│  {                                                               │
│    trip: { name, startDate, endDate, ... },                      │
│    flights: [{ flightId, direction, order }],                    │
│    transfers: [{ transfertId, linkedFlightId, direction }],      │
│    accommodations: [{ hostingId, pricingPeriodId }],             │
│    photoFile: File | null,                                       │
│    documents: [...],                                             │
│  }                                                               │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│             SERVER ACTION createTrip()                           │
│  /actions/tripActions.ts                                         │
│                                                                  │
│  await tripService.createTrip(data)                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              TripService.createTrip()                            │
│  /services/trip/trip.service.ts                                  │
│                                                                  │
│  db.$transaction([                                               │
│    // 1. Créer le Trip                                          │
│    repository.createTrip({ data, flights, transfers, ... })     │
│                                                                  │
│    // 2. Upload photo                                           │
│    uploadPhoto({ photoFile, entityId, entityType: "trip" })     │
│                                                                  │
│    // 3. Upload documents                                        │
│    documentService.uploadDocuments(documents, tripId, "trip")   │
│  ])                                                              │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              TripRepository.createTrip()                         │
│                                                                  │
│  db.trip.create({                                               │
│    data: {                                                       │
│      ...tripData,                                                │
│      flights: { create: flightsData },                          │
│      transfers: { create: transfersData },                       │
│      accommodations: { create: accommodationsData },             │
│    }                                                             │
│  })                                                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 10. Points d'attention

### Erreurs courantes

1. **Oublier les dates**
   ```typescript
   // ERREUR: startDate et endDate requis
   { trip: { name: "Mon voyage" } }

   // CORRECT
   {
     trip: {
       name: "Mon voyage",
       startDate: new Date("2024-06-15"),
       endDate: new Date("2024-06-22"),
     }
   }
   ```

2. **Date de retour avant départ**
   ```typescript
   // ERREUR: Validation échoue
   {
     startDate: new Date("2024-06-22"),
     endDate: new Date("2024-06-15"),  // Avant startDate!
   }
   ```

3. **Confondre flightId et transfertId**
   ```typescript
   // Pour TripFlight
   { flightId: "vol-123" }

   // Pour TripTransfer (c'est aussi un vol/autocar mais avec transfertId)
   { transfertId: "autocar-456", linkedFlightId: "vol-123" }
   ```

### Bonnes pratiques

1. **Toujours utiliser les hooks fournis**
   ```typescript
   import { useTrip } from "@/hooks/organigram/useTrip";
   import { useOrganigramme } from "@/hooks/organigram/useOrganigramme";
   ```

2. **Pré-remplir via URL pour création depuis un autre module**
   ```typescript
   // Depuis un vol
   router.push(`/dashboard/trip/add?flightId=${flightId}&direction=aller`);
   ```

3. **Utiliser SWR pour la synchronisation**
   ```typescript
   // Après modification d'un produit temporaire
   mutate(); // Revalide les données
   ```

---

## 11. Exemple de code

### Création d'un voyage simple

```typescript
// Données de création
const tripData: TripFormDataWithPhoto = {
  trip: {
    name: "Séjour Tunisie",
    startDate: new Date("2024-06-15"),
    endDate: new Date("2024-06-22"),
    country: "TN",
    city: "Sousse",
    currency: "EUR",
  },
  flights: [
    {
      flightId: "vol-paris-tunis-123",
      direction: { aller: true, retour: false },
      order: 1,
    },
    {
      flightId: "vol-tunis-paris-456",
      direction: { aller: false, retour: true },
      order: 4,
    },
  ],
  transfers: [
    {
      transfertId: "autocar-aeroport-hotel",
      linkedFlightId: "vol-paris-tunis-123",
      direction: { aller: true, retour: false },
      order: 2,
    },
  ],
  accommodations: [
    {
      hostingId: "hotel-paradis-beach",
      pricingPeriodId: "haute-saison-2024",
      order: 3,
    },
  ],
};

// Appel au service
const result = await createTrip(tripData);
```

---

## 12. Debugging du module Trip

### 12.1 Fichiers clés à vérifier

| Fichier | Quand le consulter |
|---------|-------------------|
| `/hooks/organigram/useTrip.ts` | Gestion du formulaire Trip |
| `/hooks/organigram/useOrganigramme.ts` | État de l'organigramme |
| `/hooks/organigram/useOrganigrammeWithTemporary.ts` | Fusion produits temporaires |
| `/contexts/OrganigrammeContext.tsx` | Context global |
| `/actions/tripActions.ts` | Server Actions |
| `/services/trip/trip.service.ts` | Service métier |
| `/types/trip.ts` | Schémas Zod |

### 12.2 Erreurs courantes et solutions

| Erreur | Cause | Solution |
|--------|-------|----------|
| "useOrganigramme hors Provider" | Hook hors du context | Envelopper avec OrganigrammeProvider |
| "Date de fin avant début" | endDate < startDate | Inverser les dates |
| Produits non affichés | globalOrder désynchronisé | Vérifier getAllItemsOrdered() |
| Transferts non liés | linkedFlightId manquant | Associer au vol correspondant |

### 12.3 Debug du Context

```typescript
// Erreur : "useOrganigramme doit être utilisé à l'intérieur d'un OrganigrammeProvider"
// Solution : Vérifier la hiérarchie des composants

// ❌ INCORRECT
function MyComponent() {
  const { selectedItems } = useOrganigramme(); // Erreur!
}

// ✅ CORRECT
<OrganigrammeProvider>
  <MyComponent />  {/* Le hook fonctionne ici */}
</OrganigrammeProvider>
```

### 12.4 Debug de l'organigramme

```typescript
const { selectedItems, globalOrder, getAllItemsOrdered } = useOrganigramme();

// Vérifier les items sélectionnés
console.log('[Organigramme] selectedItems:', {
  transport: selectedItems.transport.length,
  transfert: selectedItems.transfert.length,
  hebergement: selectedItems.hebergement.length
});

// Vérifier l'ordre global
console.log('[Organigramme] globalOrder:', globalOrder);

// Vérifier les items ordonnés
const orderedItems = getAllItemsOrdered();
console.log('[Organigramme] orderedItems:', orderedItems.map(item => ({
  id: item.id,
  section: item.section,
  order: item.order
})));
```

### 12.5 Debug des produits temporaires

```typescript
// Les produits temporaires sont stockés en JSON dans la table Trip
const tripData = await getTripById(tripId);

// Parser les produits temporaires
const temporaryProducts = JSON.parse(tripData?.temporaryProducts || '{}');
console.log('[Temporary] Products:', {
  flights: temporaryProducts.flights?.length || 0,
  transfers: temporaryProducts.transfers?.length || 0,
  accommodations: temporaryProducts.accommodations?.length || 0
});

// Vérifier un produit temporaire spécifique
temporaryProducts.flights?.forEach((temp, i) => {
  console.log(`[Temporary Flight ${i}]`, {
    id: temp.id,
    searchData: temp.searchData,
    direction: temp.direction,
    isTemporary: true  // Toujours true pour ces produits
  });
});
```

### 12.6 Debug des transferts liés

```typescript
// Les transferts peuvent être liés à des vols
data.transfers?.forEach((transfer, i) => {
  console.log(`[Transfer ${i}]`, {
    transfertId: transfer.transfertId,
    linkedFlightId: transfer.linkedFlightId,  // Peut être null
    direction: transfer.direction,
    hasLinkedFlight: !!transfer.linkedFlightId
  });

  if (transfer.linkedFlightId) {
    // Vérifier que le vol existe
    const linkedFlight = data.flights?.find(f => f.flightId === transfer.linkedFlightId);
    console.log(`[Transfer ${i}] Linked flight:`, linkedFlight ? 'Found' : 'NOT FOUND');
  }
});
```

### 12.7 Tracer le flux de création

```typescript
// Dans tripActions.ts
export async function createTrip(data) {
  console.log('[createTrip] Input:', {
    tripName: data.trip.name,
    startDate: data.trip.startDate,
    endDate: data.trip.endDate,
    flightsCount: data.flights?.length,
    transfersCount: data.transfers?.length,
    accommodationsCount: data.accommodations?.length
  });

  try {
    const result = await tripService.createTrip(data);
    console.log('[createTrip] Success:', result.id);
    revalidatePath('/dashboard/trip');
    return { success: true, data: result };
  } catch (error) {
    console.log('[createTrip] Error:', error);
    return { success: false, error: "Erreur création voyage" };
  }
}
```

### 12.8 Vérifier les dates

```typescript
// Validation des dates du voyage
const startDate = new Date(data.trip.startDate);
const endDate = new Date(data.trip.endDate);

console.log('[Trip Dates]', {
  startDate,
  endDate,
  isValid: endDate > startDate,
  duration: Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + ' jours'
});

// Vérifier que les composants sont dans la plage de dates
data.flights?.forEach((flight, i) => {
  // Le vol doit être entre startDate et endDate
  console.log(`[Flight ${i}] date check:`, {
    flightId: flight.flightId,
    order: flight.order,
    direction: flight.direction
  });
});
```
