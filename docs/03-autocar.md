# Module Autocar

## 1. Vue d'ensemble

Le module Autocar permet de gérer les transports en bus/car. Il **réutilise largement le module Vol** avec des adaptations spécifiques aux autocars.

### Fonctionnalités principales

- Création et édition d'autocars
- Gestion des stations de départ/arrivée (au lieu des aéroports)
- Informations chauffeur
- Gestion des escales
- Achat et allocation de sièges
- Utilisation comme transfert dans les voyages

### Différence architecturale importante

Le module Autocar utilise **deux approches** dans le code :

1. **Table `Flight` avec `transportMode: "AUTOCAR"`** - Pour la liste dashboard
2. **Table `Autocar` dédiée** - Pour certaines recherches

> **Note pour les juniors** : Cette incohérence existe dans le code actuel. Les composants Flight sont réutilisés avec le prop `transportType="autocar"`.

---

## 2. Structure des données

### Modèle Prisma simplifié

```prisma
model Autocar {
  id                String    @id @default(uuid())

  // Informations de départ
  departureCountry      String
  departureCity         String
  departureStation      String    // Station (pas aéroport)
  departureTerminal     String?
  departureDate         String
  departureTime         String
  departureGateTime     String?
  departureGatePlace    String?

  // Informations d'arrivée
  arrivalCountry        String
  arrivalCity           String
  arrivalStation        String    // Station (pas aéroport)
  arrivalDate           String
  arrivalTime           String

  // Informations générales
  autocarNumber         String?   // Numéro du bus
  company               String?   // Compagnie de transport
  autocarType           String?   // Type de véhicule
  prestationType        String?   // Type de prestation
  totalSeats            Int

  // Informations chauffeur
  driverName            String?
  driverPhone           String?

  // Relations
  stopovers             AutocarStopover[]
  autocarClasses        AutocarClass[]
  autocarOptions        AutocarOption[]
  seatPurchases         SeatPurchase[]
  documents             Document[]

  organizationId        String
}
```

### Différences avec Flight

| Champ Flight            | Champ Autocar      | Description                |
| ----------------------- | ------------------ | -------------------------- |
| `departureLocation`     | `departureStation` | Lieu de départ             |
| `arrivalLocation`       | `arrivalStation`   | Lieu d'arrivée             |
| `transportNumber`       | `autocarNumber`    | Numéro du véhicule         |
| `transportCompany`      | `company`          | Compagnie                  |
| `transportType`         | `autocarType`      | Type de véhicule           |
| -                       | `driverName`       | Nom du chauffeur           |
| -                       | `driverPhone`      | Téléphone du chauffeur     |
| `departureLocationIATA` | -                  | Code IATA (vol uniquement) |

---

## 3. Fichiers importants

| Fichier                                                     | Rôle                      |
| ----------------------------------------------------------- | ------------------------- |
| `/types/autocar.ts`                                         | Schémas de validation Zod |
| `/actions/autocar.actions.ts`                               | Server Actions            |
| `/lib/services/autocarService.ts`                           | Service métier            |
| `/repository/autocar/queries.ts`                            | Requêtes base de données  |
| `/app/[locale]/(protected)/dashboard/autocar/page.tsx`      | Liste des autocars        |
| `/app/[locale]/(protected)/dashboard/autocar/add/page.tsx`  | Création                  |
| `/app/[locale]/(protected)/dashboard/autocar/[id]/page.tsx` | Édition                   |

### Composants réutilisés de Flight

Le module réutilise les composants Flight avec `transportType="autocar"` :

```typescript
// Page de création autocar
import FlightForm from "@/components/Flight/CreateFlight/FlightForm";

export default function AddAutocarPage() {
  return (
    <FlightForm
      transportType="autocar" // Change le mode
      onSubmit={handleSubmit}
    />
  );
}
```

---

## 4. Formulaire

### 4.1 Structure du formulaire

Le formulaire autocar utilise `FlightForm` avec des adaptations :

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECTION DÉPART                                │
│  - Pays, Ville, Station (au lieu d'aéroport)                    │
│  - Date, Heure                                                   │
│  - Lieu de rassemblement                                         │
├─────────────────────────────────────────────────────────────────┤
│                    SECTION ARRIVÉE                               │
│  - Pays, Ville, Station                                          │
│  - Date, Heure                                                   │
├─────────────────────────────────────────────────────────────────┤
│                    INFOS GÉNÉRALES                               │
│  - Numéro autocar, Compagnie                                     │
│  - Type de véhicule, Nombre de sièges                            │
│  - Nom et téléphone du chauffeur                                 │
├─────────────────────────────────────────────────────────────────┤
│                    OPTIONS (optionnel)                           │
│  - Options additionnelles                                        │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 Champs spécifiques Autocar

```typescript
interface AutocarSpecificFields {
  // Station au lieu d'aéroport
  departureStation: string; // Requis
  arrivalStation: string; // Requis

  // Informations véhicule
  autocarNumber?: string;
  company?: string;
  autocarType?: string;
  prestationType?: string;

  // Informations chauffeur
  driverName?: string;
  driverPhone?: string;

  // Capacité
  totalSeats: number; // Requis, minimum 1
}
```

---

## 5. Validation

### 5.1 Validation Frontend (Zod)

**Fichier :** `/types/autocar.ts`

```typescript
export const autocarRaw = z.object({
  // Départ - Champs requis
  departureCountry: z.string().min(1, "Le pays de départ est requis"),
  departureCity: z.string().min(1, "La ville de départ est requise"),
  departureStation: z.string().min(1, "L'endroit de départ est requis"),
  departureDate: z.string().min(1, "La date de départ est requise"),
  departureTime: z.string().min(1, "L'heure de départ est requise"),

  // Arrivée - Champs requis
  arrivalCountry: z.string().min(1, "Le pays d'arrivée est requis"),
  arrivalCity: z.string().min(1, "La ville d'arrivée est requise"),
  arrivalStation: z.string().min(1, "L'endroit d'arrivée est requis"),
  arrivalDate: z.string().min(1, "La date d'arrivée est requise"),
  arrivalTime: z.string().min(1, "L'heure d'arrivée est requise"),

  // Infos générales
  autocarNumber: z.string().optional(),
  company: z.string().nullable().optional(),
  autocarType: z.string().nullable().optional(),
  prestationType: z.string().nullable().optional(),
  totalSeats: z.coerce
    .number()
    .min(1, "Le nombre de sièges doit être au moins 1"),

  // Chauffeur
  driverName: z.string().nullable().optional(),
  driverPhone: z.string().nullable().optional(),

  // Relations
  stopovers: z.array(autocarStopoverSchema).optional().default([]),
  autocarClasses: z.array(autocarClassSchema).optional(),
  autocarOptions: z.array(autocarOptionSchema).optional(),
  seatPurchases: z.array(seatPurchaseItemSchema).optional(),
  documents: z.array(documentSchema).optional().default([]),
});

// Schéma avec refinements
export const autocarSchema = autocarRaw
  // 1. Arrivée après départ
  .refine(
    (data) => {
      const arrivalDate = new Date(
        `${data.arrivalDate}T${data.arrivalTime || "00:00"}`
      );
      const departureDate = new Date(
        `${data.departureDate}T${data.departureTime || "00:00"}`
      );
      return arrivalDate > departureDate;
    },
    {
      message: "La date d'arrivée doit être postérieure au départ",
      path: ["arrivalDate"],
    }
  )
  // 2. Classes ne dépassent pas la capacité
  .refine(
    (data) => {
      const totalClassSeats =
        data.autocarClasses?.reduce(
          (sum, c) => sum + (c.availableSeats || 0),
          0
        ) || 0;
      return data.totalSeats >= totalClassSeats;
    },
    {
      message: "Les sièges des classes dépassent la capacité totale",
      path: ["totalSeats"],
    }
  )
  // 3. Validation des escales
  .superRefine((data, ctx) => {
    // Même logique que pour les vols
  })
  // 4. Sièges achetés ne dépassent pas la capacité
  .superRefine((data, ctx) => {
    if (data.seatPurchases && data.seatPurchases.length > 0) {
      const totalPurchased = data.seatPurchases.reduce(
        (sum, p) => sum + Number(p.quantity),
        0
      );

      if (totalPurchased > data.totalSeats) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Sièges achetés (${totalPurchased}) > Capacité (${data.totalSeats})`,
          path: ["seatPurchases", 0, "quantity"],
        });
      }
    }
  });
```

### 5.2 Différence avec la validation Vol

| Validation        | Vol                              | Autocar                 |
| ----------------- | -------------------------------- | ----------------------- |
| Champs requis     | Pays, ville, aéroport, compagnie | Pays, ville, station    |
| Chauffeur         | Non requis                       | Optionnel mais prévu    |
| Code IATA         | Optionnel                        | Non applicable          |
| Sièges par classe | Validation souple                | Doit être <= totalSeats |

---

## 6. Flux de données

### Création d'un autocar

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit FlightForm avec transportType="autocar"                │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REACT HOOK FORM                                │
│  resolver: zodResolver(flightSchema)                             │
│  Note: flightSchema gère les deux modes via transportMode       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│             SERVER ACTION createAutocar()                        │
│  /actions/autocar.actions.ts                                     │
│                                                                  │
│  1. autocarService.createAutocar(data)                          │
│  2. documentService.uploadDocuments() si documents               │
│  3. tripLinkingService.linkAutocarToTrip() si tripId            │
│  4. revalidatePath("/dashboard/autocar")                        │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              autocarService.createAutocar()                      │
│  /lib/services/autocarService.ts                                 │
│                                                                  │
│  db.$transaction([                                               │
│    db.autocar.create({ data: autocarData })                     │
│    // OU                                                         │
│    db.flight.create({                                           │
│      data: { ...flightData, transportMode: "AUTOCAR" }          │
│    })                                                            │
│  ])                                                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. Utilisation comme transfert

Les autocars peuvent être utilisés comme **transferts** dans les voyages :

```typescript
// Dans le module Trip
interface TripTransfer {
  id: string;
  tripId: string;
  transfertId: string; // ID de l'autocar (dans table Flight avec mode AUTOCAR)
  linkedFlightId?: string; // Vol auquel ce transfert est lié
  direction: "aller" | "retour";
  order: number;
}

// Exemple: Transfert aéroport → hôtel
const transfer = {
  transfertId: "autocar-123",
  linkedFlightId: "flight-456", // Lié au vol d'arrivée
  direction: "aller",
};
```

### Différence Transport vs Transfert

| Type          | Rôle                         | Exemple          |
| ------------- | ---------------------------- | ---------------- |
| **Transport** | Moyen de transport principal | Bus Paris → Lyon |
| **Transfert** | Liaison entre deux points    | Aéroport → Hôtel |

Dans l'organigramme du Trip :

- **Transport Autocar** : Composant principal du voyage
- **Transfert** : Toujours de type Autocar, lié à un vol

---

## 8. Points d'attention

### Erreurs courantes

1. **Confusion entre les tables**

   ```typescript
   // ATTENTION: Le code utilise parfois Flight, parfois Autocar
   // Page dashboard: utilise Flight avec transportMode="AUTOCAR"
   const autocars = await db.flight.findMany({
     where: { transportMode: "AUTOCAR" }
   });

   // Recherche: utilise parfois la table Autocar
   const results = await db.autocar.findMany({ ... });
   ```

2. **Oublier totalSeats**

   ```typescript
   // ERREUR: totalSeats est requis et doit être >= 1
   { departureCity: "Paris", arrivalCity: "Lyon" }  // Manque totalSeats

   // CORRECT
   { departureCity: "Paris", arrivalCity: "Lyon", totalSeats: 50 }
   ```

3. **Utiliser les mauvais champs**

   ```typescript
   // ERREUR: Utiliser les champs de vol
   {
     departureLocation: "Gare de Lyon";
   } // C'est pour les vols

   // CORRECT pour autocar
   {
     departureStation: "Gare de Lyon";
   }
   ```

### Bonnes pratiques

1. **Toujours spécifier transportType**

   ```typescript
   <FlightForm transportType="autocar" ... />
   ```

2. **Utiliser les actions autocar**

   ```typescript
   import { createAutocar, updateAutocar } from "@/actions/autocar.actions";
   // Ne pas utiliser les actions flight pour les autocars
   ```

3. **Vérifier le mode de transport**
   ```typescript
   // Dans les requêtes
   const isAutocar = data.transportMode?.toLowerCase() === "autocar";
   ```

---

## 9. Exemple de code complet

### Création d'un autocar

```typescript
// Page de création
import FlightForm from "@/components/Flight/CreateFlight/FlightForm";
import { createAutocar, updateAutocar } from "@/actions/autocar.actions";
import { AutocarFormData } from "@/types/autocar";

export default function AddAutocarPage() {
  const handleSubmit = async (
    data: AutocarFormData,
    documentsToDelete: string[]
  ) => {
    const result = await createAutocar(data);
    return {
      success: result.success,
      error: result.error,
      flight: data, // Retourne sous "flight" pour compatibilité FlightForm
    };
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Créer un autocar</h1>
      <FlightForm transportType="autocar" onSubmit={handleSubmit} />
    </div>
  );
}
```

### Recherche d'autocars

```typescript
// API Route de recherche
// /app/api/autocar/search/route.ts
import { flightService } from "@/lib/services/flightServices";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  // Utilise flightService avec transportMode AUTOCAR
  const results = await flightService.search({
    query,
    transportMode: "AUTOCAR",
    departureCity: searchParams.get("departureCity"),
    arrivalCity: searchParams.get("arrivalCity"),
  });

  return Response.json(results);
}
```

---

## 10. Récapitulatif des différences Vol/Autocar

| Aspect        | Vol                     | Autocar                              |
| ------------- | ----------------------- | ------------------------------------ |
| **Table**     | Flight                  | Flight (mode AUTOCAR) ou Autocar     |
| **Lieu**      | Aéroport (IATA)         | Station                              |
| **Compagnie** | transportCompany        | company                              |
| **Numéro**    | transportNumber         | autocarNumber                        |
| **Chauffeur** | Non                     | driverName, driverPhone              |
| **Bagages**   | Configuration détaillée | Simplifiée                           |
| **Transfert** | Non                     | Oui (dans Trip)                      |
| **Composant** | FlightForm              | FlightForm (transportType="autocar") |

---

## 11. Debugging du module Autocar

### 11.1 Point critique : Confusion des tables

Le module utilise **deux approches** dans le code :

```typescript
// DASHBOARD : Table Flight avec transportMode="AUTOCAR"
const autocars = await db.flight.findMany({
  where: { transportMode: "AUTOCAR", organizationId }
});

// RECHERCHE : Peut utiliser la table Autocar dédiée
const results = await db.autocar.findMany({ where: { organizationId } });

// Debug : Identifier la source
console.log('[Autocar] Source check:', { fromFlight: autocars.length });
```

### 11.2 Fichiers clés

| Fichier | Rôle |
|---------|------|
| `/types/autocar.ts` | Schéma Zod spécifique |
| `/actions/autocar.actions.ts` | Server Actions |
| `/repository/autocar/queries.ts` | Requêtes (contient des console.log) |

### 11.3 Erreurs courantes

| Erreur | Solution |
|--------|----------|
| "Station requise" | Remplir `departureStation`/`arrivalStation` (pas aéroport) |
| "totalSeats minimum 1" | Définir `totalSeats >= 1` |
| Données non affichées | Vérifier `transportMode: "AUTOCAR"` dans la requête |

### 11.4 Debug du mode de transport

```typescript
// Vérifier que le mode est bien autocar
console.log('[Autocar] Mode check:', {
  transportType: props.transportType,  // Doit être "autocar"
  isAutocar: props.transportType === "autocar"
});

// Dans la validation
const mode = (data.transportMode || "flight").toLowerCase();
if (mode !== "autocar") {
  console.warn('[Autocar] Mauvais mode:', mode);
}
```

### 11.5 Champs spécifiques à vérifier

```typescript
// Champs autocar (différents des champs vol)
console.log('[Autocar] Fields:', {
  departureStation: data.departureStation,  // Pas departureLocation
  arrivalStation: data.arrivalStation,      // Pas arrivalLocation
  autocarNumber: data.autocarNumber,        // Pas transportNumber
  driverName: data.driverName,              // Spécifique autocar
  totalSeats: data.totalSeats               // Requis
});
```
