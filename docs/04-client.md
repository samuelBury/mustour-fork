# Module Client

## 1. Vue d'ensemble

Le module Client est un **CRM** (Customer Relationship Management) permettant de gérer les informations des clients de l'agence de voyage. Il utilise le système **EntitySheet**, un pattern générique réutilisé par les modules Société et Fournisseur.

### Fonctionnalités principales

- Création et édition de fiches clients
- Gestion des adresses secondaires
- Clients adjoints (membres de famille, accompagnants)
- Suivi commercial (actions, rappels)
- Documents attachés
- Système de notation

---

## 2. Pattern EntitySheet

### Qu'est-ce que EntitySheet ?

EntitySheet est un **système de formulaire générique** qui permet de créer des formulaires similaires pour différentes entités (Client, Société, Fournisseur) à partir d'une **configuration**.

```
┌─────────────────────────────────────────────────────────────────┐
│                     ENTITYSHEET SYSTEM                           │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                    Configuration                        │    │
│  │  - clientConfig.ts                                      │    │
│  │  - companyConfig.ts                                     │    │
│  │  - supplierConfig.ts                                    │    │
│  └────────────────────────────────────────────────────────┘    │
│                            │                                     │
│                            ▼                                     │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              EntitySheet Component                      │    │
│  │  Génère le formulaire basé sur la config               │    │
│  └────────────────────────────────────────────────────────┘    │
│                            │                                     │
│                            ▼                                     │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                  EntityService                          │    │
│  │  Gère create/update/delete pour toutes les entités     │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### Avantages

1. **Code réutilisable** : Un seul composant pour plusieurs entités
2. **Configuration déclarative** : Les champs sont définis en JSON
3. **Maintenance simplifiée** : Modifier la config modifie le formulaire

---

## 3. Structure des données

### Modèle Prisma simplifié

```prisma
model Client {
  id              String    @id @default(uuid())
  reference       String    @unique    // Référence unique auto-générée

  // Informations personnelles
  civility        String               // Monsieur, Madame
  firstName       String
  lastName        String
  birthDate       DateTime?
  birthPlace      String?
  nationality     String?
  profession      String?
  photo           String?

  // Coordonnées
  address         String
  postalCode      String
  city            String
  country         String
  phone           String?
  homePhone       String?
  officePhone     String?
  email           String?
  fax             String?

  // Informations complémentaires
  rating          Int?      @default(0)  // Note 0-5
  info            String?                // Notes libres

  // Relations
  secondaryAddresses  SecondaryAddress[]
  linkedClients       LinkedClient[]       // Clients adjoints
  commercialActions   CommercialAction[]
  documents           Document[]

  // Lien société
  companyId       String?
  company         Company?  @relation(...)

  // Multi-tenant
  organizationId  String
  createdAt       DateTime  @default(now())
}

model LinkedClient {
  id              String    @id @default(uuid())
  clientId        String
  relationship    String              // "Conjoint", "Enfant", "Parent"
  isActive        Boolean   @default(true)

  // Mêmes champs que Client
  civility        String?
  firstName       String
  lastName        String
  // ... autres champs personnels et de contact

  client          Client    @relation(...)
}

model SecondaryAddress {
  id              String    @id @default(uuid())
  clientId        String

  address         String
  postalCode      String
  city            String
  country         String
  phone           String?
  email           String?

  client          Client    @relation(...)
}

model CommercialAction {
  id              String    @id @default(uuid())
  clientId        String

  title           String              // Titre de l'action
  date            DateTime?
  observation     String?             // Notes
  firstName       String?             // Contact si différent du client
  lastName        String?
  phone           String?
  email           String?

  client          Client    @relation(...)
}
```

---

## 4. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/EntitySheet/configs/clientConfig.ts` | Configuration du formulaire |
| `/components/EntitySheet/index.tsx` | Composant générique |
| `/components/ClientSheet/index.tsx` | Wrapper pour le client |
| `/types/client.ts` | Types et validation Zod |
| `/repository/client/queries.ts` | Requêtes base de données |
| `/services/clientRelationTypeService.ts` | Gestion des types de relation |
| `/app/api/client/route.ts` | API REST |
| `/app/[locale]/(protected)/dashboard/clients/` | Pages clients |

---

## 5. Configuration EntitySheet

### 5.1 Fichier de configuration

**Fichier :** `/components/EntitySheet/configs/clientConfig.ts`

```typescript
export const clientConfig: EntitySheetConfig = {
  // Identifiant de l'entité
  entityType: "client",
  entityLabel: "Client",

  // Schéma de validation Zod
  schema: clientSchema,

  // Endpoint API
  apiEndpoint: "/api/client",

  // Thème visuel
  theme: ENTITY_THEMES.client,

  // Fonctionnalités activées
  features: {
    hasLinkedEntities: true,      // Clients adjoints
    hasSecondaryAddresses: true,  // Adresses secondaires
    hasCommercial: true,          // Suivi commercial
    hasDocuments: true,           // Documents attachés
    hasRating: true,              // Système de notation
    hasPhoto: true,               // Photo du client
    hasButtons: true,             // Boutons d'action
  },

  // Sections du formulaire
  sections: [
    {
      id: SECTION_IDS.PERSONAL,
      title: "Informations personnelles",
      color: "#ffffff",
      fields: [
        {
          name: "civility",
          label: "Civilité",
          type: "select",
          required: true,
          options: [
            { label: "Sélectionner une civilité", value: "" },
            { label: "Monsieur", value: "Monsieur" },
            { label: "Madame", value: "Madame" },
          ],
        },
        {
          name: "firstName",
          label: "Prénom",
          type: "text",
          required: true,
          placeholder: "Prénom",
        },
        {
          name: "lastName",
          label: "Nom",
          type: "text",
          required: true,
          placeholder: "Nom",
        },
        // ... autres champs
      ],
    },
    {
      id: SECTION_IDS.CONTACT,
      title: "Coordonnées",
      color: "#166678",
      fields: [
        {
          name: "address",
          label: "Adresse",
          type: "text",
          required: true,
        },
        // ... autres champs
      ],
    },
    // Sections spéciales (gérées automatiquement par EntitySheet)
    {
      id: SECTION_IDS.SECONDARY_ADDRESSES,
      title: "Coordonnées secondaires",
      defaultFolded: true,  // Replié par défaut
    },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial",
    },
    {
      id: SECTION_IDS.LINKED_CLIENTS,
      title: "Clients Adjoints",
    },
  ],

  // Messages de feedback
  messages: {
    success: "Client enregistré avec succès",
    error: "Erreur lors de l'enregistrement du client",
  },
};
```

### 5.2 Types de champs supportés

| Type | Rendu | Exemple |
|------|-------|---------|
| `text` | Input texte | Prénom, Nom |
| `email` | Input email avec validation | Email |
| `phone` | Input téléphone | Téléphone |
| `date` | Date picker | Date de naissance |
| `select` | Menu déroulant | Civilité, Pays |
| `textarea` | Zone de texte | Informations |
| `number` | Input numérique | Note |

---

## 6. Validation

### 6.1 Validation Frontend (Zod)

**Fichier :** `/types/client.ts`

```typescript
// Schéma pour les informations de contact
const contactInformationSchema = z.object({
  phone: z.string().optional(),
  homePhone: z.string().optional(),
  officePhone: z.string().optional(),
  email: z.string()
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "L'adresse email n'est pas valide",
    })
    .optional(),
  fax: z.string().optional(),
  address: z.string().min(1, "L'adresse est requise").transform(transform),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise").transform(transform),
  country: z.string().min(1, "Le pays est requis"),
});

// Schéma pour les informations personnelles
const personalInformationSchema = z.object({
  civility: z.string({
    required_error: "La civilité est requise",
  }),
  firstName: z.string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .transform(transform),
  lastName: z.string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .transform(transform),
  birthDate: z.string().optional().nullish(),
  birthPlace: z.string().nullish().transform(transform),
  nationality: z.string().optional().nullish(),
  profession: z.string().optional().nullish().transform(transform),
  rating: z.number().min(0).max(5).optional(),
  info: z.string().optional(),
  photo: z.union([z.string(), fileSchema, z.null()]).optional(),
  company: z.string().optional(),
});

// Schéma pour les clients adjoints
export const linkedClientSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  isActive: z.boolean().optional().default(true),
  relationship: z.string().min(1, "Le type de relation est requis"),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  documents: z.array(documentSchema).optional().default([]),
});

// Schéma principal du client
export const clientSchema = z.object({
  id: z.string().optional(),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  documents: z.array(documentSchema).optional().default([]),
  secondaryAddresses: z.array(secondaryAddressSchema).optional().default([]),
  linkedClients: z.array(linkedClientSchema).optional().default([]),
});

// Fonction de transformation (normalise les chaînes)
function transform(val: string) {
  if (val === "" || val === null || val === undefined) return undefined;
  return val.toLowerCase().trim();
}

export type ClientFormData = z.infer<typeof clientSchema>;
```

### 6.2 Schéma d'adresse secondaire

```typescript
export const secondaryAddressSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  address: z.string().min(1, "L'adresse secondaire est requise").transform(transform),
  postalCode: z.string().min(1, "Le code postal secondaire est requis"),
  city: z.string().min(1, "La ville secondaire est requise").transform(transform),
  country: z.string().min(1, "Le pays secondaire est requis"),
  phone: z.string().optional().nullish(),
  officePhone: z.string().optional().nullish(),
  email: z.string().email("Email invalide").or(z.literal("")).optional(),
  fax: z.string().optional().nullish(),
});
```

---

## 7. Flux de données

### Création d'un client

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit le formulaire EntitySheet avec clientConfig            │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ENTITYSHEET COMPONENT                         │
│                                                                  │
│  1. useEntityForm() hook                                         │
│     - React Hook Form + Zod validation                          │
│     - Gestion photo et documents                                 │
│                                                                  │
│  2. Rendu basé sur config.sections                              │
│     - PersonalInformation section                                │
│     - ContactInformation section                                 │
│     - SecondaryAddresses section                                 │
│     - LinkedEntitiesList section                                 │
│     - Commercial section                                         │
└───────────────────────────┬─────────────────────────────────────┘
                            │ onSubmit()
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               POST /api/client                                   │
│                                                                  │
│  1. parseEntityFormData(formData)                               │
│     - Extraction des champs                                      │
│     - Gestion des fichiers                                       │
│                                                                  │
│  2. entityService.create("client", input, orgId, userId)        │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              entityCreateService.create()                        │
│                                                                  │
│  1. Upload photo si présente                                     │
│  2. Upload documents si présents                                 │
│  3. db.client.create({                                          │
│       data: {                                                    │
│         ...clientData,                                           │
│         organizationId,                                          │
│         reference: generateReference(),                          │
│         secondaryAddresses: { create: [...] },                  │
│         linkedClients: { create: [...] },                       │
│       }                                                          │
│     })                                                           │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                       POSTGRESQL                                 │
│  INSERT INTO "Client" (...)                                      │
│  INSERT INTO "SecondaryAddress" (...)                            │
│  INSERT INTO "LinkedClient" (...)                                │
└─────────────────────────────────────────────────────────────────┘
```

### Recherche de clients

```typescript
// /repository/client/queries.ts
export const searchClients = async (
  organizationId: string,
  search: string,
  field?: "firstName" | "lastName" | "email" | "phone" | "all"
) => {
  if (!search || search.length < 2) return [];

  let whereCondition: Prisma.ClientWhereInput = { organizationId };

  const searchValue = search.trim().toLowerCase();

  if (field && field !== "all") {
    // Recherche sur un champ spécifique
    whereCondition[field] = { contains: searchValue, mode: "insensitive" };
  } else {
    // Recherche sur tous les champs
    whereCondition.OR = [
      { firstName: { contains: searchValue, mode: "insensitive" } },
      { lastName: { contains: searchValue, mode: "insensitive" } },
      { email: { contains: searchValue, mode: "insensitive" } },
      { phone: { contains: searchValue, mode: "insensitive" } },
      { reference: { contains: searchValue, mode: "insensitive" } },
    ];
  }

  return db.client.findMany({
    where: whereCondition,
    take: 10,  // Maximum 10 résultats
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
};
```

---

## 8. Types de relations client

Les clients adjoints peuvent avoir différents types de relation :

```typescript
// Types de relation par défaut
const defaultRelationTypes = [
  "Famille",
  "Ami",
  "Collègue",
  "Autre",
];

// Service de gestion des types de relation
// /services/clientRelationTypeService.ts
export const clientRelationTypeService = {
  async getRelationTypes(organizationId: string) {
    // Récupère les types personnalisés de l'organisation
    // ou les types par défaut
  },

  async createRelationType(organizationId: string, name: string) {
    // Crée un nouveau type de relation
  },
};
```

---

## 9. Points d'attention

### Erreurs courantes

1. **Oublier les champs requis**
   ```typescript
   // ERREUR: Champs manquants
   {
     firstName: "Jean",
     // Manque: lastName, civility, address, postalCode, city, country
   }

   // CORRECT
   {
     civility: "Monsieur",
     firstName: "Jean",
     lastName: "Dupont",
     address: "123 rue de Paris",
     postalCode: "75001",
     city: "Paris",
     country: "FR",
   }
   ```

2. **Email invalide**
   ```typescript
   // ERREUR
   { email: "jean.dupont" }

   // CORRECT
   { email: "jean.dupont@email.com" }
   // OU vide (optionnel)
   { email: "" }
   ```

3. **Relation manquante pour client adjoint**
   ```typescript
   // ERREUR: relationship requis
   linkedClients: [{
     firstName: "Marie",
     lastName: "Dupont",
     // Manque: relationship
   }]

   // CORRECT
   linkedClients: [{
     firstName: "Marie",
     lastName: "Dupont",
     relationship: "Conjoint",  // Requis!
   }]
   ```

### Bonnes pratiques

1. **Utiliser la configuration EntitySheet**
   ```typescript
   // Ne pas créer de formulaire custom, utiliser clientConfig
   import { clientConfig } from "@/components/EntitySheet/configs/clientConfig";
   ```

2. **Normaliser les données**
   ```typescript
   // Les données sont automatiquement transformées :
   // - Trim des espaces
   // - Conversion en minuscules pour firstName, lastName, etc.
   ```

3. **Gérer les photos et documents séparément**
   ```typescript
   // L'EntitySheet gère automatiquement les uploads
   // Les fichiers sont envoyés via FormData
   ```

---

## 10. Exemple de code

### Utilisation du composant EntitySheet

```typescript
// Page de création client
import EntitySheet from "@/components/EntitySheet";
import { clientConfig } from "@/components/EntitySheet/configs/clientConfig";

export default function NewClientPage() {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Nouveau client</h1>
      <EntitySheet config={clientConfig} />
    </div>
  );
}
```

### Recherche de clients (composant)

```typescript
"use client";

import { useState } from "react";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function ClientSearch() {
  const [search, setSearch] = useState("");

  const { data: clients, isLoading } = useSWR(
    search.length >= 2 ? `/api/client/search?q=${search}` : null,
    fetcher
  );

  return (
    <div>
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un client (min. 2 caractères)"
        className="border p-2 rounded"
      />

      {isLoading && <p>Chargement...</p>}

      {clients && (
        <ul className="mt-2">
          {clients.map((client) => (
            <li key={client.id}>
              {client.firstName} {client.lastName} - {client.email}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

### API de création

```typescript
// /app/api/client/route.ts
import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { entityService } from "@/services/entity/entity.service";
import { parseEntityFormData } from "@/lib/entity/parseFormData";

export async function POST(request: Request) {
  const session = await validateSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const input = parseEntityFormData(formData, "client");

    const client = await entityService.create(
      "client",
      input,
      session.user.organizationId,
      session.user.id
    );

    return NextResponse.json(client);
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur lors de la création" },
      { status: 500 }
    );
  }
}
```

---

## 11. Debugging du module Client

### 11.1 Fichiers clés à vérifier

| Fichier | Quand le consulter |
|---------|-------------------|
| `/components/EntitySheet/configs/clientConfig.ts` | Configuration du formulaire |
| `/components/EntitySheet/index.tsx` | Composant principal EntitySheet |
| `/services/entity/entity.service.ts` | Service générique entités |
| `/types/client.ts` | Schéma de validation Zod |
| `/repository/client/queries.ts` | Requêtes Prisma |

### 11.2 Erreurs courantes et solutions

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Email invalide" | Format incorrect | Vérifier format ou laisser vide |
| "Relation requise" | linkedClient sans relationship | Ajouter le type de relation |
| "Adresse requise" | Champs manquants | Remplir address, city, postalCode, country |
| P2002 | Doublon email/référence | Vérifier l'unicité |

### 11.3 Debug de la config EntitySheet

```typescript
import { clientConfig } from "@/components/EntitySheet/configs/clientConfig";

// Inspecter la config
console.log('[EntitySheet] Config:', {
  entityType: clientConfig.entityType,
  sections: clientConfig.sections.map(s => s.id),
  features: clientConfig.features
});

// Champs requis
const requiredFields = clientConfig.sections
  .flatMap(s => s.fields || [])
  .filter(f => f.required)
  .map(f => f.name);
console.log('[EntitySheet] Required:', requiredFields);
```

### 11.4 Debug des clients adjoints

```typescript
// Vérifier les linkedClients
data.linkedClients?.forEach((client, i) => {
  console.log(`[LinkedClient ${i}]`, {
    name: `${client.firstName} ${client.lastName}`,
    hasRelationship: !!client.relationship,  // ⚠️ OBLIGATOIRE
    relationship: client.relationship
  });
});
```

### 11.5 Tracer le flux EntitySheet

```typescript
// Dans le hook useEntityForm
console.log('[EntityForm] State:', {
  isValid: form.formState.isValid,
  errors: Object.keys(form.formState.errors),
  isDirty: form.formState.isDirty
});

// Avant soumission
const onSubmit = async (data) => {
  console.log('[EntityForm] Submit:', {
    firstName: data.firstName,
    lastName: data.lastName,
    linkedClientsCount: data.linkedClients?.length
  });
};
```
