# Module Hébergement (Hosting)

## 1. Vue d'ensemble

Le module Hébergement permet de gérer les hôtels, resorts et villages vacances avec un système de tarification avancé. C'est l'un des modules les plus complexes de l'application.

### Fonctionnalités principales

- Création et édition d'hébergements (hôtels, resorts, villages vacances)
- Gestion des types de chambres avec configuration des lits
- Plan du bâtiment (étages, couloirs, chambres)
- Système de tarification par périodes et sous-périodes
- Gestion des activités, restaurants et salles
- Association aux voyages (trips)

---

## 2. Structure des données

### Modèle Prisma simplifié

```prisma
model Hosting {
  id              String    @id @default(uuid())
  title           String                          // Nom de l'hôtel
  address         String
  city            String
  postalCode      String
  region          String
  country         String
  stars           String                          // Nombre d'étoiles
  hostingType     HostingType                     // HOTEL, RESORT, HOLIDAY_VILLAGE
  photo           String?

  // Relations
  roomTypes       RoomType[]                      // Types de chambres
  pricingPeriods  PricingPeriod[]                 // Périodes tarifaires
  distances       HostingDistance[]               // Distances aux lieux d'intérêt
  activities      Activity[]                      // Activités proposées
  restaurants     Restaurant[]                    // Restaurants de l'hôtel
  salles          Salle[]                         // Salles de réunion/événements
  personnel       Personnel[]                     // Personnel de l'hôtel

  organizationId  String                          // Multi-tenant
}

model RoomType {
  id            String    @id @default(uuid())
  hostingId     String
  name          String?
  type          String?
  totalRooms    Int?                              // Nombre total de chambres
  maxOccupancy  Int?                              // Capacité max
  adults        Int?
  children      Int?
  infants       Int?

  // Relations
  sections      RoomSection[]                     // Sections avec lits
  photos        RoomPhoto[]
  roomPrices    RoomPrice[]                       // Prix par période
}

model PricingPeriod {
  id          String    @id @default(uuid())
  hostingId   String
  name        String                              // Ex: "Haute saison 2024"
  startDate   DateTime
  endDate     DateTime

  // Relations
  subPeriods        PricingSubPeriod[]            // Sous-périodes (weekend, semaine)
  roomAvailabilities RoomAvailability[]           // Disponibilités
  roomPrices        RoomPrice[]                   // Prix des chambres
}
```

---

## 3. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/Hosting/index.tsx` | Composant principal du formulaire |
| `/components/Hosting/GlobalInfo.tsx` | Informations de base (adresse, contact) |
| `/components/Hosting/GeneralInfos.tsx` | Infos générales (nb chambres, parking) |
| `/components/Hosting/RoomTypeListing.tsx` | Liste des types de chambres |
| `/components/Hosting/HostingPlan.tsx` | Plan du bâtiment |
| `/components/Hosting/pricing/PricingPeriodForm.tsx` | Formulaire périodes tarifaires |
| `/types/hosting.ts` | Schémas de validation Zod |
| `/types/hostingPricing.ts` | Types pour la tarification |
| `/services/hosting/pricing.service.ts` | Logique métier tarification |
| `/repository/hosting/queries.ts` | Requêtes base de données |

---

## 4. Formulaire

### 4.1 Structure du formulaire à onglets

Le formulaire hébergement est divisé en **6 onglets** :

```
┌──────────────────────────────────────────────────────────────────┐
│  [Infos générales] [Chambres] [Plan] [Tarifs] [Rétro.] [Allot.] │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│                    Contenu de l'onglet actif                    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### 4.2 Onglet "Informations générales"

**Composants utilisés :**
- `GlobalInfo.tsx` - Adresse, contact, étoiles
- `GeneralInfos.tsx` - Nombre de chambres, équipements
- `ActivitiesAndRestaurants.tsx` - Activités, restaurants, salles

**Champs principaux :**

```typescript
// Informations obligatoires
{
  title: string;       // Nom de l'hôtel (requis)
  address: string;     // Adresse (requis)
  city: string;        // Ville (requis)
  postalCode: string;  // Code postal (requis)
  region: string;      // Région (requis)
  country: string;     // Pays (requis)
  stars: string;       // Nombre d'étoiles
  hostingType: "HOTEL" | "RESORT" | "HOLIDAY_VILLAGE";
}

// Informations optionnelles
{
  email?: string;
  phone1?: string;
  phone2?: string;
  fax?: string;
  website?: string;
  contact?: string;       // Nom du contact principal
  responsible?: string;   // Responsable sélectionné parmi le personnel
}
```

### 4.3 Onglet "Types de chambres"

**Composant :** `RoomTypeListing.tsx`

Permet de créer différents types de chambres avec :
- Nom et type de chambre
- Capacité (adultes, enfants, bébés)
- Configuration des lits (sections)
- Photos de la chambre
- Équipements

**Structure d'un type de chambre :**

```typescript
interface RoomType {
  name: string;           // Ex: "Suite Junior"
  type: string;           // Ex: "Suite"
  totalRooms: number;     // Nombre de chambres de ce type
  maxOccupancy: number;   // Capacité max
  adults: number;
  children: number;
  infants: number;
  size: number;           // Superficie en m²

  // Configuration des lits par section
  sections: Array<{
    sectionType: string;  // Ex: "Chambre principale"
    regularBeds: Array<{
      bedType: string;    // Ex: "Lit double"
      bedCount: number;
      adultCount: number;
      childCount: number;
    }>;
    extraBeds: Array<{...}>;
  }>;
}
```

### 4.4 Onglet "Plan du bâtiment"

**Composant :** `HostingPlan.tsx`

Permet de définir la structure physique de l'hôtel :
- Bâtiments
- Étages par bâtiment
- Couloirs par étage
- Numérotation des chambres
- Chambres communicantes

### 4.5 Onglet "Périodes tarifaires"

**Composant :** `PricingPeriodForm.tsx`

Système de tarification multi-dimensionnel :

```
┌─────────────────────────────────────────────────────┐
│                 PÉRIODE PRINCIPALE                  │
│        "Haute saison" (01/06 - 31/08/2024)         │
├─────────────────────────────────────────────────────┤
│  ┌───────────────┐  ┌───────────────┐              │
│  │ SOUS-PÉRIODE  │  │ SOUS-PÉRIODE  │              │
│  │   "Weekend"   │  │   "Semaine"   │              │
│  │  Sam-Dim      │  │  Lun-Ven      │              │
│  └───────────────┘  └───────────────┘              │
├─────────────────────────────────────────────────────┤
│  Prix par type de chambre et combinaison d'âges    │
│  - Suite: 200€ (2 adultes), 250€ (2 adultes + 1 enfant)
│  - Standard: 100€ (2 adultes), 130€ (2A + 1E)     │
└─────────────────────────────────────────────────────┘
```

---

## 5. Validation

### 5.1 Validation Frontend (Zod)

**Fichier :** `/types/hosting.ts`

```typescript
// Schéma principal de validation
export const hostingSchema = z.object({
  // Champs obligatoires avec messages d'erreur en français
  title: z.string().min(1, "Le nom est requis"),
  address: z.string().min(1, "L'adresse est requise"),
  city: z.string().min(1, "La ville est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  region: z.string().min(1, "La région est requise"),
  country: z.string().min(1, "Le pays est requis"),
  stars: z.string(),
  hostingType: z.enum(["HOTEL", "RESORT", "HOLYDAY_VILLAGE"]),

  // Champs optionnels
  email: z.union([
    z.string().email("Email invalide"),
    z.literal(""),
    z.null()
  ]).optional(),

  // Validation des nombres avec transformation
  numberOfRooms: z
    .union([z.number(), z.string()])
    .transform((val) => (val === "" ? null : Number(val)))
    .nullable(),

  // Tableaux avec validation personnalisée
  personnel: z.array(personnelSchema).optional().default([]),
  distances: distanceSchema.optional().default([]),
  activities: activitySchema.optional().default([]),
  restaurants: restaurantSchema.optional().default([]),
  salles: salleSchema.optional().default([]),
});

// Type TypeScript généré automatiquement
export type HostingFormData = z.infer<typeof hostingSchema>;
```

**Validation du personnel :**

```typescript
export const personnelSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  role: z.string().min(1, "Le rôle est requis"),
  email: z.union([
    z.string().email("Email invalide"),
    z.literal(""),
    z.null()
  ]).optional().nullable(),
  phone: z.string()
    .regex(
      /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
      "Numéro de téléphone invalide"
    )
    .optional()
    .or(z.literal(""))
    .nullable(),
});
```

**Validation des types de chambre avec unicité :**

```typescript
export const roomTypeSchema = z.object({
  name: z.string().optional(),
  totalRooms: createNumberSchema("Le nombre de chambres doit être un nombre"),
  maxOccupancy: createNumberSchema("Le nombre maximum d'occupants doit être un nombre"),
  regularBeds: z.array(bedSchema).optional().default([]),
  // ... autres champs
})
.superRefine((data, ctx) => {
  // Vérification de l'unicité des types de lit
  const seenRegularBeds = new Map();
  data.regularBeds?.forEach((bed, index) => {
    if (seenRegularBeds.has(bed.bedType)) {
      ctx.addIssue({
        code: "custom",
        message: "Ce type de lit est déjà sélectionné.",
        path: ["regularBeds", index, "bedType"],
      });
    } else {
      seenRegularBeds.set(bed.bedType, index);
    }
  });
});
```

### 5.2 Validation Backend

**API Route :** `/app/api/hostings/route.ts`

```typescript
export async function POST(request: Request) {
  // 1. Vérification de la session
  const session = await validateSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  // 2. Parsing du FormData
  const formData = await request.formData();

  // 3. Re-validation côté serveur avec Zod
  const validatedData = hostingSchema.safeParse(parsedData);
  if (!validatedData.success) {
    return NextResponse.json(
      { error: validatedData.error.message },
      { status: 400 }
    );
  }

  // 4. Vérification de doublon
  const existing = await db.hosting.findFirst({
    where: {
      title: validatedData.data.title,
      organizationId: session.user.organizationId,
    },
  });
  if (existing) {
    return NextResponse.json({ error: "Hôtel déjà existant" }, { status: 409 });
  }

  // 5. Création en base de données
  const hosting = await db.hosting.create({
    data: {
      ...validatedData.data,
      organizationId: session.user.organizationId,
    },
  });

  return NextResponse.json(hosting);
}
```

---

## 6. Flux de données complet

### Création d'un hébergement

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit le formulaire dans /components/Hosting/index.tsx       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REACT HOOK FORM                                │
│  const form = useForm<HostingFormData>({                        │
│    resolver: zodResolver(hostingSchema)  ◄── Validation Zod    │
│  });                                                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │ form.handleSubmit(onSubmit)
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      onSubmit()                                  │
│  1. hostingSchema.parse(data)  ◄── Re-validation                │
│  2. Création FormData (pour photo)                               │
│  3. fetch("/api/hostings", { method: "POST", body: formData })  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              API ROUTE /api/hostings/route.ts                    │
│  1. validateSession()           ◄── Authentification            │
│  2. hostingSchema.safeParse()   ◄── Validation serveur          │
│  3. Vérification doublon                                         │
│  4. Upload photo si présente                                     │
│  5. db.hosting.create()         ◄── Prisma                      │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      POSTGRESQL                                  │
│  INSERT INTO "Hosting" (title, address, city, ...)              │
└─────────────────────────────────────────────────────────────────┘
```

### Gestion des périodes tarifaires

```
┌─────────────────────────────────────────────────────────────────┐
│           PricingPeriodForm.tsx (composant)                      │
│  Formulaire de création/édition de période                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│        pricingService.createPricingPeriod()                      │
│  /services/hosting/pricing.service.ts                            │
│                                                                  │
│  1. checkPeriodOverlaps() ◄── Vérifie chevauchements            │
│     - Si chevauchement → Erreur avec détails                    │
│     - Si OK → Continue                                           │
│                                                                  │
│  2. pricingMutations.createPricingPeriod() ◄── Repository       │
│                                                                  │
│  3. documentService.uploadDocuments() ◄── Si documents          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│           pricingMutations (Repository)                          │
│  /repository/pricing/mutations.ts                                │
│                                                                  │
│  db.pricingPeriod.create({                                      │
│    data: {                                                       │
│      hostingId,                                                  │
│      name,                                                       │
│      startDate,                                                  │
│      endDate,                                                    │
│    }                                                             │
│  })                                                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. Système de tarification complexe

### 7.1 Concepts clés

**Période principale :** Plage de dates (ex: "Haute saison" du 01/06 au 31/08)

**Sous-période :** Division de la période principale
- WEEKDAYS (jours de semaine)
- WEEKEND (week-end)
- WEEKLY (hebdomadaire)
- MONTHLY (mensuel)

**Type de tarification (PricingType) :**
- `PURCHASE` - Prix d'achat (ce que l'agence paie)
- `SALE` - Prix de vente (ce que le client paie)
- `ALLOTMENT` - Prix pour les blocs pré-réservés

### 7.2 Tarification par position

Le prix peut varier selon la position de l'occupant dans la chambre :

```typescript
// Exemple: Suite pour 3 personnes
{
  roomTypeId: "suite-123",
  pricingPeriodId: "haute-saison-2024",
  prices: [
    { position: 1, price: 100 },  // 1er occupant: 100€
    { position: 2, price: 50 },   // 2ème occupant: 50€
    { position: 3, price: 30 },   // 3ème occupant: 30€
  ]
}
// Total pour 3 personnes: 180€
```

### 7.3 Tarification par combinaison d'âges

Les prix varient selon la combinaison adultes/enfants/bébés :

```typescript
// Prix pour différentes combinaisons
{
  "2 Adultes": 200,
  "2 Adultes + 1 Enfant": 230,
  "2 Adultes + 2 Enfants": 250,
  "1 Adulte + 1 Enfant": 150,
}
```

### 7.4 Cascade de prix (fallback)

Quand on cherche un prix, le système suit cette logique :

```
1. Prix spécifique à la date ?
   └─ OUI → Utiliser ce prix
   └─ NON → Continuer

2. Prix de la sous-période ?
   └─ OUI → Utiliser ce prix
   └─ NON → Continuer

3. Prix de la période principale ?
   └─ OUI → Utiliser ce prix
   └─ NON → Prix non disponible
```

---

## 8. Points d'attention

### Erreurs courantes

1. **Oublier les champs requis**
   ```typescript
   // ERREUR: region manquant
   const data = { title: "Mon Hotel", city: "Paris", ... };

   // CORRECT: tous les champs requis présents
   const data = { title: "Mon Hotel", city: "Paris", region: "IDF", ... };
   ```

2. **Mauvais format de nombre**
   ```typescript
   // Les champs numériques acceptent string OU number
   // Le schéma transforme automatiquement
   numberOfRooms: "50"  // OK, converti en 50
   numberOfRooms: 50    // OK
   numberOfRooms: ""    // OK, converti en null
   ```

3. **Chevauchement de périodes**
   - Le service vérifie automatiquement les chevauchements
   - Une erreur détaillée est retournée avec les périodes en conflit

### Bonnes pratiques

1. **Toujours utiliser le hook useForm avec zodResolver**
   ```typescript
   const form = useForm<HostingFormData>({
     resolver: zodResolver(hostingSchema),
     defaultValues: { ... }
   });
   ```

2. **Gérer les erreurs de validation**
   ```typescript
   form.handleSubmit(
     (data) => { /* succès */ },
     (errors) => {
       console.log("Erreurs:", errors);
       toast({ title: "Veuillez corriger les erreurs", status: "error" });
     }
   );
   ```

3. **Utiliser les composants existants**
   - `LabelBlock` pour wrapper les champs avec label et erreur
   - `PersonnelFields` pour les listes de personnel
   - `Select` pour les sélections avec options

---

## 9. Exemple de code complet

### Création d'un hébergement minimal

```typescript
// types/hosting.ts - Le schéma existe déjà
import { hostingSchema, HostingFormData } from "@/types/hosting";

// Dans le composant
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

function MonComposant() {
  const form = useForm<HostingFormData>({
    resolver: zodResolver(hostingSchema),
    defaultValues: {
      title: "",
      address: "",
      city: "",
      postalCode: "",
      region: "",
      country: "",
      stars: "3",
      hostingType: "HOTEL",
    },
  });

  const onSubmit = async (data: HostingFormData) => {
    const formData = new FormData();

    // Ajouter tous les champs au FormData
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (typeof value === "object") {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      }
    });

    const response = await fetch("/api/hostings", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      toast({ title: "Hôtel créé!" });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <input {...form.register("title")} placeholder="Nom de l'hôtel" />
      {form.formState.errors.title && (
        <span className="text-red-500">
          {form.formState.errors.title.message}
        </span>
      )}
      {/* Autres champs... */}
      <button type="submit">Créer</button>
    </form>
  );
}
```

---

## 10. Debugging du module Hébergement

### 10.1 Fichiers clés à vérifier

| Fichier | Quand le consulter |
|---------|-------------------|
| `/hooks/hosting/usePricing.ts` | Problèmes de chargement des prix |
| `/hooks/hosting/usePricingTable.ts` | Problèmes de tableau des combinaisons d'âges |
| `/hooks/usePricingDates.ts` | Problèmes de sélection de dates/périodes |
| `/services/hosting/pricing.service.ts` | Erreurs de logique métier tarification |
| `/repository/pricing/mutations.ts` | Erreurs de sauvegarde en base |
| `/components/Hosting/pricing/PricingPeriodForm.tsx` | Problèmes de formulaire tarification |

### 10.2 Erreurs courantes et solutions

| Erreur | Cause probable | Solution |
|--------|----------------|----------|
| "Chevauchement de périodes" | Dates qui se superposent avec une période existante | Vérifier les dates dans Prisma Studio, ajuster les plages |
| "Prix non sauvegardés" | `pricingPeriodId` ou `subPeriodId` manquant | Vérifier la sélection de période avant de sauvegarder |
| "Combinaisons vides" | Pas de types d'âge configurés pour l'organisation | Créer des AgeTypes dans les paramètres |
| "RoomType non trouvé" | ID de chambre invalide ou supprimé | Rafraîchir la page, vérifier l'existence en base |

### 10.3 Debug du flux de tarification

```typescript
// Dans usePricing.ts - Ajouter ces logs pour tracer le flux
console.log('[usePricing] roomTypeId:', roomTypeId);
console.log('[usePricing] subPeriodId:', subPeriodId);
console.log('[usePricing] SWR data:', data);

// Dans le service pricing.service.ts
console.log('[PricingService] Creating period:', { name, startDate, endDate });
console.log('[PricingService] Overlap check result:', overlappingPeriods);

// Dans le repository
console.log('[Repository] Prisma create data:', createData);
```

### 10.4 Vérifier les périodes avec Prisma Studio

```bash
# Ouvrir l'interface de base de données
npx prisma studio

# Tables à vérifier :
# - PricingPeriod : périodes principales
# - PricingSubPeriod : sous-périodes
# - RoomPrice : prix par chambre
# - RoomAvailability : disponibilités
```

### 10.5 Debug de validation Zod pour les types de chambre

```typescript
import { roomTypeSchema } from "@/types/hosting";

// Tester un type de chambre
const roomData = {
  name: "Suite",
  totalRooms: 10,
  maxOccupancy: 4,
  sections: [{ regularBeds: [{ bedType: "double", bedCount: 1 }] }]
};

const result = roomTypeSchema.safeParse(roomData);
if (!result.success) {
  result.error.issues.forEach(issue => {
    console.log('[Validation]', issue.path.join('.'), ':', issue.message);
  });
}
```

### 10.6 Points de debug pour les prix

```typescript
// Vérifier la cascade de prix (fallback)
const getPriceDebug = (roomTypeId: string, date: Date) => {
  console.log('[Price] Looking for:', { roomTypeId, date });

  // 1. Prix spécifique à la date
  const datePrice = findDateSpecificPrice(roomTypeId, date);
  console.log('[Price] Date-specific:', datePrice);

  // 2. Prix sous-période
  const subPeriodPrice = findSubPeriodPrice(roomTypeId, date);
  console.log('[Price] Sub-period:', subPeriodPrice);

  // 3. Prix période principale
  const periodPrice = findPeriodPrice(roomTypeId, date);
  console.log('[Price] Period:', periodPrice);

  return datePrice || subPeriodPrice || periodPrice;
};
```
