# Guide Complet EntitySheet

> **Documentation complète** pour comprendre et utiliser le système EntitySheet - Un composant polymorphe pour créer des fiches d'entités (Client, Société, Fournisseur, etc.) sans duplication de code.

---

## Table des matières

1. [Introduction](#1-introduction)
2. [Les 3 Configurations Essentielles](#2-les-3-configurations-essentielles)
3. [Constants et Contrôle du Layout](#3-constants-et-contrôle-du-layout)
4. [Tutoriel : Créer une Fiche Supplier](#4-tutoriel-créer-une-fiche-supplier)
5. [Système de Sections](#5-système-de-sections)
6. [Gestion des Entités Liées](#6-gestion-des-entités-liées)
7. [Système de Thèmes et Couleurs](#7-système-de-thèmes-et-couleurs)
8. [Concepts Avancés](#8-concepts-avancés)
9. [Référence API](#9-référence-api)

---

## 1. Introduction

### 1.1 Qu'est-ce que EntitySheet ?

**EntitySheet** est un composant React **polymorphe** (générique) qui permet de créer des fiches d'entités complètes (formulaires complexes) en utilisant uniquement de la **configuration** au lieu de dupliquer du code.

**Avant EntitySheet** :
```tsx
// ❌ Code dupliqué pour chaque type d'entité
<ClientSheet />      // 500 lignes de code
<CompanySheet />     // 500 lignes similaires
<SupplierSheet />    // 500 lignes similaires
// → 1500 lignes au total !
```

**Avec EntitySheet** :
```tsx
// ✅ Un seul composant + configurations
<EntitySheet config={clientConfig} />
<EntitySheet config={companyConfig} />
<EntitySheet config={supplierConfig} />
// → Composant unique + 3 fichiers de config
```

### 1.2 Architecture Simplifiée

```
┌──────────────────────────────────────────────────┐
│          EntitySheet (Composant Unique)          │
│                                                  │
│  Reçoit une CONFIG → Rend l'UI correspondante   │
└──────────────────────────────────────────────────┘
                      ▲
                      │
        ┌─────────────┴─────────────┐
        │                           │
┌───────────────┐          ┌────────────────┐
│ clientConfig  │          │ companyConfig  │
│               │          │                │
│ - schema      │          │ - schema       │
│ - sections    │          │ - sections     │
│ - features    │          │ - features     │
└───────────────┘          └────────────────┘
```

### 1.3 Quand utiliser EntitySheet ?

✅ **Utilisez EntitySheet pour** :
- Créer une nouvelle fiche d'entité (Client, Société, Fournisseur, Employé, etc.)
- Formulaires complexes avec sections multiples
- Gestion de photos, documents, adresses secondaires
- Entités avec relations (clients adjoints, employés, etc.)

❌ **N'utilisez PAS EntitySheet pour** :
- Formulaires simples (1-2 champs)
- Formulaires avec logique métier très spécifique
- Composants sans structure répétitive

### 1.4 Flux de données

```
1. User remplit le formulaire
        ↓
2. React Hook Form gère l'état
        ↓
3. Validation avec Zod schema
        ↓
4. Transformation en FormData (avec fichiers)
        ↓
5. Envoi à config.apiEndpoint
        ↓
6. Backend traite (Entity Service)
        ↓
7. Affichage succès/erreur
```

---

## 2. Les 3 Configurations Essentielles

EntitySheet fonctionne avec **3 types de configuration** qui travaillent ensemble :

```
┌─────────────────────────────────────────────────────┐
│  1. EntitySheetConfig (Configuration Principale)    │
│     → Définit la structure globale de la fiche      │
└─────────────────────────────────────────────────────┘
                        │
         ┌──────────────┴──────────────┐
         │                             │
┌────────────────────┐      ┌──────────────────────┐
│ 2. LinkedEntities  │      │ 3. EntityFields      │
│    Config          │      │    Config            │
│                    │      │                      │
│ → Entités liées    │      │ → Affichage champs   │
│   (employés, etc.) │      │   (par type)         │
└────────────────────┘      └──────────────────────┘
```

### 2.1 EntitySheetConfig (Configuration Principale)

**Fichier** : `/components/EntitySheet/configs/{entity}Config.ts`
**Exemples** : `clientConfig.ts`, `companyConfig.ts`

#### Structure complète

```typescript
export const companyConfig: EntitySheetConfig = {
  // 1. IDENTITÉ DE L'ENTITÉ
  entityType: "company",           // Type technique (DB, API)
  entityLabel: "Société",          // Label affichage UI

  // 2. VALIDATION
  schema: companySchema,           // Schema Zod pour validation

  // 3. API
  apiEndpoint: "/api/company",     // Endpoint pour create/update

  // 4. FEATURES (fonctionnalités)
  features: {
    hasLinkedEntities: true,       // Peut avoir des entités liées
    hasSecondaryAddresses: false,  // Peut avoir adresses secondaires
    hasCommercial: true,           // Module suivi commercial
    hasDocuments: true,            // Gestion documents
    hasRating: true,               // Système de notation (étoiles)
    hasPhoto: true,                // Upload photo/logo
    hasButtons: true,              // Boutons action (historique, etc.)
  },

  // 5. SECTIONS (cœur de la config)
  sections: [
    {
      id: "companyInfo",           // ID unique (référence dans constants)
      title: "Informations société",
      color: "#ffffff",            // Couleur de la section
      fields: [                    // Liste des champs
        {
          name: "name",            // Nom du champ (schema Zod)
          label: "Raison sociale",
          type: "text",
          required: true,
          placeholder: "Nom de la société",
        },
        // ... autres champs
      ],
    },
    // ... autres sections
  ],

  // 6. MESSAGES
  messages: {
    success: "Société enregistrée avec succès",
    error: "Erreur lors de l'enregistrement",
  },
};
```

#### Propriétés détaillées

| Propriété | Type | Description |
|-----------|------|-------------|
| `entityType` | `"client" \| "company" \| "supplier"` | Type technique de l'entité |
| `entityLabel` | `string` | Label affiché dans l'UI |
| `schema` | `ZodSchema` | Schema de validation Zod |
| `apiEndpoint` | `string` | Endpoint API (POST/PUT) |
| `features` | `object` | Fonctionnalités activées |
| `sections` | `SectionConfig[]` | Sections de la fiche |
| `messages` | `{ success, error }` | Messages personnalisés |

#### Types de champs disponibles

```typescript
type FieldType =
  | "text"      // Input texte simple
  | "email"     // Input email avec validation
  | "phone"     // Input téléphone
  | "date"      // Date picker
  | "select"    // Dropdown avec options
  | "textarea"  // Zone de texte multiligne
  | "number"    // Input numérique
  | "file";     // Upload de fichier
```

### 2.2 LinkedEntitiesConfig (Entités Liées)

**Fichier** : `/components/EntitySheet/configs/linked{Entity}Config.ts`
**Exemples** : `linkedClientsConfig.ts`, `linkedEmployeesConfig.ts`

#### Qu'est-ce qu'une entité liée ?

Une **entité liée** est une sous-entité rattachée à l'entité principale :
- **Clients adjoints** liés à un Client payeur
- **Employés** liés à une Société
- **Contacts** liés à un Fournisseur

#### Structure

```typescript
export const linkedEmployeesConfig: LinkedEntitiesConfig<CompanyFormData> = {
  // 1. IDENTITÉ
  entityType: "company",                    // Type de l'entité parente
  entityLabel: "employé",                   // Label singulier
  entityLabelPlural: "employés",            // Label pluriel
  relationshipLabel: "Poste",               // Label de la relation

  // 2. API
  duplicateCheckEndpoint: null,             // Endpoint vérification doublons
  relationTypesEndpoint: "/api/employee-departments",

  // 3. AFFICHAGE
  showPersonalInfo: true,                   // Afficher infos personnelles
  showContactInfo: true,                    // Afficher coordonnées
  showRelationship: false,                  // Afficher champ relation
  showPhoto: true,                          // Afficher gestion photo

  // 4. REACT HOOK FORM
  fieldArrayName: "employeeCompanies",      // Nom du champ array

  // 5. VALIDATION
  duplicateCheckFields: ["firstName", "lastName", "email"],
  validationSchema: linkedEmployeeSchema,   // Schema Zod

  // 6. ADMIN
  adminSettingsUrl: "/admin/employee-departments",
  showAdminSettings: false,
};
```

#### Utilisation dans EntitySheet

```typescript
// Dans EntitySheet/index.tsx
case "linkedEmployees":
  return (
    <LinkedEntitiesList
      control={control}
      setValue={setValue}
      config={linkedEmployeesConfig}  // ← Config utilisée ici
      // ...
    />
  );
```

### 2.3 EntityFieldsConfig (Contrôle d'Affichage)

**Fichier** : `/components/EntitySheet/configs/entityFieldsConfig.ts`

#### Rôle

Cette config contrôle **quels champs afficher** pour chaque type d'entité dans les sections PersonalInformation et ContactInformation.

#### Structure

```typescript
export const entityFieldsConfigs: Record<EntityType, EntityFieldConfig> = {
  client: {
    entityType: "client",
    personalFields: {
      showCivility: true,
      showFirstName: true,
      showLastName: true,
      showBirthDate: true,       // ✅ Client a date de naissance
      showBirthPlace: true,
      showNationality: true,
      showProfession: true,
      showRating: true,
      showInfo: true,
      showCompany: true,         // ✅ Client peut être lié à société
      showPhoto: true,
      showDocuments: true,
      showButtons: true,
    },
    contactFields: {
      showHomePhone: true,       // ✅ Téléphone domicile
      showOfficePhone: true,     // ✅ Téléphone bureau
      showMobile: false,
      showFax: false,
      showWebsite: false,
      // ...
    },
  },

  company: {
    entityType: "company",
    personalFields: {
      showCivility: true,
      showFirstName: true,
      showLastName: true,
      showBirthDate: true,
      showBirthPlace: true,
      showNationality: true,
      showProfession: true,
      showRating: true,
      showInfo: true,
      showCompany: false,        // ❌ Société n'a pas de société parente
      showPhoto: true,
      showDocuments: true,
      showButtons: true,
      infoLabel: "Description",  // ✅ Label personnalisé
    },
    contactFields: {
      showHomePhone: false,      // ❌ Pas de téléphone domicile
      showOfficePhone: true,     // ✅ Téléphone bureau
      showMobile: true,          // ✅ Mobile
      showFax: true,             // ✅ Fax
      showEmail: true,
      showWebsite: false,
      addressLabel: "Siège social",  // ✅ Label personnalisé
      phoneLabel: "Téléphone principal",
    },
  },
};
```

#### Utilisation

```typescript
// Dans EntityPersonalInformation.tsx
const config = getEntityFieldConfig(entityType);

{config.personalFields.showBirthDate && (
  <DatePicker {...register("birthDate")} />
)}

{config.personalFields.showCompany && (
  <Select {...register("company")} />
)}
```

---

## 3. Constants et Contrôle du Layout

**Fichier** : `/components/EntitySheet/constants.ts`

Les constants définissent **l'ordre d'affichage** des sections et des champs. C'est crucial pour le layout.

### 3.1 SECTION_IDS - Identifiants de Sections

```typescript
export const SECTION_IDS = {
  PERSONAL: "personal",
  COMPANY_INFO: "companyInfo",
  SUPPLIER_INFO: "supplierInfo",
  CONTACT: "contact",
  HEADQUARTERS: "headquarters",
  SECONDARY_ADDRESSES: "secondaryAddresses",
  COMMERCIAL: "commercial",
  LINKED_CLIENTS: "linkedClients",
  CONTACT_PERSONS: "contactPersons",
  PAYMENT_TERMS: "paymentTerms",
  CERTIFICATIONS: "certifications",
  LINKED_EMPLOYEES: "linkedEmployees",
  RESPONSIBLE: "responsible",  // ✅ Nouveau : bloc responsable
} as const;
```

**Rôle** :
- Référence centrale pour toutes les sections
- Utilisé dans les configs (`section.id`)
- Type-safe avec TypeScript
- Évite les typos (autocomplete)

**Exemple d'utilisation** :
```typescript
// Dans clientConfig.ts
sections: [
  {
    id: SECTION_IDS.PERSONAL,  // ✅ Type-safe
    title: "Informations personnelles",
    // ...
  },
]
```

### 3.2 Layouts de Sections (Ordre d'Affichage)

```typescript
export const PERSONAL_LAYOUT_SECTIONS: SectionId[] = [
  SECTION_IDS.PERSONAL,
  SECTION_IDS.COMPANY_INFO,
  SECTION_IDS.SUPPLIER_INFO,
];

export const CONTACT_LAYOUT_SECTIONS: SectionId[] = [
  SECTION_IDS.CONTACT,
  SECTION_IDS.HEADQUARTERS,
];
```

**Rôle** :
- Définit quel **layout utiliser** pour afficher la section
- Les sections dans `PERSONAL_LAYOUT_SECTIONS` utilisent le layout à 3 colonnes
- Les sections dans `CONTACT_LAYOUT_SECTIONS` utilisent le layout coordonnées

**Impact** :
```typescript
// Dans DynamicSection.tsx
if (PERSONAL_LAYOUT_SECTIONS.includes(section.id)) {
  // → Utilise le layout 3 colonnes avec COL1, COL2, COL3
}

if (CONTACT_LAYOUT_SECTIONS.includes(section.id)) {
  // → Utilise le layout coordonnées
}
```

### 3.3 Contrôle UI des Sections

```typescript
export const SECTIONS_WITH_ADD_BUTTON: SectionId[] = [
  SECTION_IDS.SECONDARY_ADDRESSES,
  SECTION_IDS.LINKED_CLIENTS,
  SECTION_IDS.CONTACT_PERSONS,
  SECTION_IDS.CERTIFICATIONS,
];

export const SECTIONS_WITHOUT_TITLE: SectionId[] = [
  SECTION_IDS.PERSONAL,
  SECTION_IDS.COMPANY_INFO,
  SECTION_IDS.SUPPLIER_INFO,
];
```

**Rôle** :
- `SECTIONS_WITH_ADD_BUTTON` : Sections avec bouton "+" pour ajouter
- `SECTIONS_WITHOUT_TITLE` : Sections rendues sans wrapper `<BlockTitle>`

### 3.4 Ordre des Champs - Colonnes (Layout Vertical)

C'est ici que l'ordre d'affichage est défini !

```typescript
export const PERSONAL_FIELDS_COL1 = [
  "civility",      // 1er champ affiché
  "lastName",      // 2ème champ affiché
  "birthDate",     // 3ème champ affiché
  "nationality",   // 4ème champ affiché
  "legalForm",     // (pour company)
  "name",          // (pour company)
  "country",       // (pour company)
  "capital",       // (pour company)
] as const;
```

**Rendu visuel** :
```
┌──────────────┐
│  Civilité    │ ← civility (1er)
│  Nom         │ ← lastName (2ème)
│  Né le       │ ← birthDate (3ème)
│  Nationalité │ ← nationality (4ème)
└──────────────┘
```

**Suite des colonnes** :
```typescript
export const PERSONAL_FIELDS_COL2_START = [
  "rating",      // Début colonne 2
  "firstName",
  "vatNumber",   // (pour company)
  "siret",       // (pour company)
  "apeCode",     // (pour company)
] as const;

export const PERSONAL_FIELDS_COL2_END = [
  "profession",  // Fin colonne 2 (après birthPlace)
] as const;

export const PERSONAL_FIELDS_COL3 = [
  "info",        // Colonne 3 (champs larges)
  "company",
  "description",
] as const;
```

**Layout complet à 3 colonnes** :
```
┌────────────┬────────────┬──────────────────┐
│   COL1     │   COL2     │      COL3        │
├────────────┼────────────┼──────────────────┤
│ civility   │ rating     │ info (textarea)  │
│ lastName   │ firstName  │                  │
│ birthDate  │ birthPlace │                  │
│ nationality│ profession │ company (select) │
└────────────┴────────────┴──────────────────┘
```

**Comment DynamicSection utilise ces constants** :
```typescript
// Dans DynamicSection.tsx
const renderPersonalLayout = () => {
  return (
    <div className="flex gap-4">
      {/* Colonne 1 */}
      <div>
        {PERSONAL_FIELDS_COL1.map(fieldName => (
          <DynamicFieldRenderer field={getField(fieldName)} />
        ))}
      </div>

      {/* Colonne 2 */}
      <div>
        {PERSONAL_FIELDS_COL2_START.map(fieldName => (
          <DynamicFieldRenderer field={getField(fieldName)} />
        ))}
        {/* Champ spécial birthPlace */}
        {PERSONAL_FIELDS_COL2_END.map(fieldName => (
          <DynamicFieldRenderer field={getField(fieldName)} />
        ))}
      </div>

      {/* Colonne 3 */}
      <div>
        {PERSONAL_FIELDS_COL3.map(fieldName => (
          <DynamicFieldRenderer field={getField(fieldName)} />
        ))}
      </div>
    </div>
  );
};
```

### 3.5 Ordre des Champs - Lignes (Layout Horizontal)

```typescript
export const COMPANY_FIELDS_ROW1 = [
  "address",     // Affichés sur la même ligne
  "postalCode",
  "city",
  "country",
] as const;
```

**Rendu visuel** :
```
┌─────────┬──────────┬──────┬──────┐
│ Adresse │ CP       │ Ville│ Pays │  ← Même ligne
└─────────┴──────────┴──────┴──────┘
```

### 3.6 Champs Spéciaux

```typescript
export const SPECIAL_FIELDS = {
  BIRTH_PLACE: "birthPlace",  // Affiché entre COL2_START et COL2_END
  BIRTH_DATE: "birthDate",    // Calcul automatique de l'âge
  AGE: "age",                 // Champ calculé (lecture seule)
  RATING: "rating",           // Affichage étoiles
} as const;
```

**Comportements spéciaux** :
- `birthPlace` : Positionné manuellement (pas dans COL2_START/END)
- `birthDate` : Déclenche le calcul de l'âge
- `age` : Calculé automatiquement, non éditable
- `rating` : Affichage avec étoiles au lieu de input number

### 3.7 Ajouter un Nouveau Champ

**Exemple** : Vous voulez ajouter un champ `middleName` après `firstName`

**Étape 1** : Trouver la bonne colonne
```typescript
// middleName doit être après firstName
// firstName est dans COL2_START
```

**Étape 2** : Ajouter dans le constant
```typescript
export const PERSONAL_FIELDS_COL2_START = [
  "rating",
  "firstName",
  "middleName",  // ✅ Nouveau champ ajouté ici
  "vatNumber",
  "siret",
  "apeCode",
] as const;
```

**Étape 3** : Le champ s'affichera automatiquement à la bonne position !

---

## 4. Tutoriel : Créer une Fiche Supplier Étape par Étape

Créons ensemble une fiche complète pour gérer des **Fournisseurs**.

### 4.1 Prérequis

✅ Avoir le modèle Prisma `Supplier` créé
✅ Avoir les endpoints API `/api/supplier`

### 4.2 Étape 1 : Créer le Schema Zod

**Fichier** : `/types/supplier.ts`

```typescript
import { z } from "zod";
import { documentSchema, fileSchema } from ".";

// Schéma pour la validation
export const supplierSchema = z.object({
  id: z.string().optional(),

  // Informations de base
  name: z.string().min(1, "Le nom est requis"),
  category: z.string().optional(),
  rating: z.number().min(0).max(5).default(0),

  // Contact
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone: z.string().optional(),
  email: z.string().email("Email invalide").or(z.literal("")).optional(),
  website: z.string().url("URL invalide").or(z.literal("")).optional(),

  // Documents
  documents: z.array(documentSchema).optional().default([]),

  // Photo (logo du fournisseur)
  photo: z.union([z.string(), fileSchema, z.null()]).optional(),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;
```

### 4.3 Étape 2 : Créer supplierConfig.ts

**Fichier** : `/components/EntitySheet/configs/supplierConfig.ts`

```typescript
import { z } from "zod";
import { EntitySheetConfig } from "./types";
import { SECTION_IDS } from "../constants";
import { supplierSchema } from "@/types/supplier";

export const supplierConfig: EntitySheetConfig = {
  // Identité
  entityType: "supplier",
  entityLabel: "Fournisseur",
  schema: supplierSchema,
  apiEndpoint: "/api/supplier",

  // Features
  features: {
    hasLinkedEntities: false,       // Pas d'entités liées
    hasSecondaryAddresses: false,   // Pas d'adresses secondaires
    hasCommercial: false,           // Pas de suivi commercial
    hasDocuments: true,             // ✅ Documents
    hasRating: true,                // ✅ Notation
    hasPhoto: true,                 // ✅ Logo
    hasButtons: false,
  },

  // Sections
  sections: [
    {
      id: SECTION_IDS.SUPPLIER_INFO,
      title: "Informations fournisseur",
      color: "#ffffff",
      fields: [
        {
          name: "name",
          label: "Nom du fournisseur",
          type: "text",
          required: true,
          placeholder: "Nom du fournisseur",
        },
        {
          name: "category",
          label: "Catégorie",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "Transport", value: "transport" },
            { label: "Hébergement", value: "accommodation" },
            { label: "Restauration", value: "catering" },
            { label: "Activités", value: "activities" },
          ],
        },
        {
          name: "rating",
          label: "Note",
          type: "number",
        },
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
          placeholder: "Adresse",
        },
        {
          name: "postalCode",
          label: "Code postal",
          type: "text",
          required: true,
          placeholder: "Code postal",
        },
        {
          name: "city",
          label: "Ville",
          type: "text",
          required: true,
          placeholder: "Ville",
        },
        {
          name: "country",
          label: "Pays",
          type: "select",
          required: true,
          options: [], // Sera peuplé dynamiquement
        },
        {
          name: "phone",
          label: "Téléphone",
          type: "phone",
          placeholder: "Téléphone",
        },
        {
          name: "email",
          label: "Email",
          type: "email",
          placeholder: "contact@fournisseur.com",
        },
        {
          name: "website",
          label: "Site web",
          type: "text",
          placeholder: "https://www.fournisseur.com",
        },
      ],
    },
  ],

  // Messages
  messages: {
    success: "Fournisseur enregistré avec succès",
    error: "Erreur lors de l'enregistrement du fournisseur",
  },
};
```

### 4.4 Étape 3 : Configurer entityFieldsConfig

**Fichier** : `/components/EntitySheet/configs/entityFieldsConfig.ts`

```typescript
export const entityFieldsConfigs: Record<EntityType, EntityFieldConfig> = {
  // ... client, company configs existants

  supplier: {
    entityType: "supplier",
    personalFields: {
      showCivility: false,
      showFirstName: false,
      showLastName: false,
      showBirthDate: false,
      showBirthPlace: false,
      showNationality: false,
      showProfession: false,
      showRating: true,           // ✅ Notation fournisseur
      showInfo: true,
      showCompany: false,
      showPhoto: true,
      showDocuments: true,
      showButtons: false,
      lastNameLabel: "Nom du fournisseur",  // Label personnalisé
      infoLabel: "Notes",
    },
    contactFields: {
      showHomePhone: false,
      showOfficePhone: true,
      showMobile: true,
      showFax: true,
      showWebsite: true,          // ✅ Site web pour fournisseur
      phoneLabel: "Téléphone",
    },
  },
};
```

### 4.5 Étape 4 : Mettre à jour types/entity.ts

```typescript
// Ajouter "supplier" au type EntityType
export type EntityType = "client" | "company" | "supplier";
```

### 4.6 Étape 5 : Créer le Wrapper Component

**Fichier** : `/components/SupplierSheet/index.tsx`

```typescript
"use client";

import EntitySheet from "@/components/EntitySheet";
import { supplierConfig } from "@/components/EntitySheet/configs/supplierConfig";
import { SupplierFormData } from "@/types/supplier";

interface SupplierSheetProps {
  supplierData?: SupplierFormData;
  userRole?: string;
}

export default function SupplierSheet({
  supplierData,
  userRole
}: SupplierSheetProps) {
  return (
    <EntitySheet
      config={supplierConfig}
      entityData={supplierData}
      userRole={userRole}
    />
  );
}
```

### 4.7 Étape 6 : Utiliser dans une Page

**Fichier** : `/app/[locale]/(protected)/suppliers/[id]/page.tsx`

```typescript
import SupplierSheet from "@/components/SupplierSheet";
import { db } from "@/lib/database/db";

export default async function SupplierPage({
  params
}: {
  params: { id: string }
}) {
  // Récupérer le fournisseur
  const supplier = await db.supplier.findUnique({
    where: { id: params.id },
    include: {
      documents: true,
    },
  });

  return (
    <div>
      <h1>Fiche Fournisseur</h1>
      <SupplierSheet
        supplierData={supplier || undefined}
        userRole="USER"
      />
    </div>
  );
}
```

### 4.8 Code Backend (API Routes)

**Fichier** : `/app/api/supplier/route.ts`

```typescript
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import { entityService } from "@/services/entity/entity.service";
import { EntityType } from "@/types/entity";
import { NextResponse } from "next/server";
import { parseEntityFormData } from "@/lib/entity/utils/formDataParser";

async function POST(request: Request) {
  const { user } = await validateSession();

  const entityType: EntityType = "supplier";
  const input = await parseEntityFormData(request, entityType);

  const result = await entityService.create(
    entityType,
    input,
    user.organizationId,
    user.id
  );

  if (!result.success) {
    return NextResponse.json(
      { error: result.error },
      { status: 500 }
    );
  }

  return NextResponse.json(result.data, { status: 201 });
}

const protectedPOST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  POST
);

export { protectedPOST as POST };
```

### 4.9 Résultat

Vous avez maintenant une fiche Fournisseur complète avec :
- ✅ Formulaire avec validation Zod
- ✅ Upload de logo
- ✅ Gestion de documents
- ✅ Système de notation
- ✅ API create/update
- ✅ 0 duplication de code !

---

## 5. Système de Sections

### 5.1 Types de Sections

Il existe **2 types de sections** dans EntitySheet :

#### Type 1 : Sections avec Champs (Dynamic)

Sections définies avec un tableau de `fields` dans la config.

```typescript
{
  id: "supplierInfo",
  title: "Informations fournisseur",
  fields: [           // ✅ Array de champs
    { name: "name", label: "Nom", type: "text" },
    { name: "category", label: "Catégorie", type: "select" },
  ],
}
```

**Rendu** : Utilise `DynamicSection` → `DynamicFieldRenderer`

#### Type 2 : Sections Spéciales (Custom Component)

Sections sans `fields`, utilisant un composant custom.

```typescript
{
  id: "linkedClients",
  title: "Clients Adjoints",
  // ❌ Pas de fields
  // → EntitySheet utilise un switch/case pour rendre LinkedEntitiesList
}
```

**Rendu** : Composant custom (LinkedEntitiesList, Commercial, etc.)

### 5.2 Anatomie d'une SectionConfig

```typescript
interface SectionConfig {
  id: string;                    // ID unique (SECTION_IDS)
  title: string;                 // Titre affiché
  color?: string;                // Couleur de fond (#166678)
  fields?: FieldConfig[];        // Champs (si section dynamique)
  defaultFolded?: boolean;       // Plié par défaut ?
  className?: {                  // Classes CSS custom
    title?: string;
    container?: string;
  };
}
```

### 5.3 Sections Prédéfinies

| Section ID | Type | Description |
|------------|------|-------------|
| `personal` | Dynamic | Infos personnelles (nom, prénom, etc.) |
| `companyInfo` | Dynamic | Infos société (raison sociale, SIRET) |
| `contact` | Dynamic | Coordonnées (adresse, téléphone) |
| `secondaryAddresses` | Custom | Adresses secondaires (liste) |
| `linkedClients` | Custom | Clients adjoints |
| `linkedEmployees` | Custom | Employés |
| `responsible` | Custom | Responsable d'une entité (optionnel) |
| `commercial` | Custom | Suivi commercial |

### 5.4 Créer une Section Custom

**Exemple** : Section "Certifications" pour les fournisseurs

**Étape 1** : Ajouter l'ID dans constants
```typescript
export const SECTION_IDS = {
  // ... existants
  CERTIFICATIONS: "certifications",
};
```

**Étape 2** : Créer le composant
**Fichier** : `/components/EntitySheet/sections/CertificationsList.tsx`

```typescript
export function CertificationsList({ control, register }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "certifications",
  });

  return (
    <div>
      {fields.map((field, index) => (
        <div key={field.id}>
          <input {...register(`certifications.${index}.name`)} />
          <input {...register(`certifications.${index}.date`)} />
          <button onClick={() => remove(index)}>Supprimer</button>
        </div>
      ))}
      <button onClick={() => append({ name: "", date: "" })}>
        Ajouter
      </button>
    </div>
  );
}
```

**Étape 3** : Ajouter dans EntitySheet
```typescript
// Dans EntitySheet/index.tsx, dans renderSection()
case "certifications":
  return <CertificationsList control={control} register={register} />;
```

**Étape 4** : Ajouter dans la config
```typescript
sections: [
  // ...
  {
    id: SECTION_IDS.CERTIFICATIONS,
    title: "Certifications",
    color: "#d8d7c3",
  },
]
```

---

## 6. Gestion des Entités Liées

### 6.1 Qu'est-ce qu'une Entité Liée ?

Une **entité liée** est une sous-entité attachée à l'entité principale via une relation many-to-many.

**Exemples** :
- Client payeur → Clients adjoints (famille)
- Société → Employés
- Fournisseur → Contacts

### 6.2 Composant LinkedEntitiesList

**Fichier** : `/components/EntitySheet/sections/LinkedEntitiesList.tsx`

Composant **générique** qui gère :
- ✅ Ajout/modification/suppression d'entités liées
- ✅ Vérification de doublons
- ✅ Upload de photos et documents
- ✅ Formulaire modal avec validation

### 6.3 Exemple Complet : Employees d'une Company

#### Étape 1 : Créer linkedEmployeesConfig.ts

```typescript
import { LinkedEntitiesConfig } from "./commonTypes";
import { CompanyFormData } from "./companyConfig";
import { linkedEmployeeSchema } from "@/types/company";

export const linkedEmployeesConfig: LinkedEntitiesConfig<CompanyFormData> = {
  // Identité
  entityType: "company",
  entityLabel: "employé",
  entityLabelPlural: "employés",
  relationshipLabel: "Poste",

  // API
  duplicateCheckEndpoint: null,
  relationTypesEndpoint: "/api/employee-departments",

  // Visibilité
  showPersonalInfo: true,
  showContactInfo: true,
  showRelationship: false,
  showPhoto: true,

  // React Hook Form
  fieldArrayName: "employeeCompanies",  // Important !

  // Validation
  duplicateCheckFields: ["firstName", "lastName", "email"],
  validationSchema: linkedEmployeeSchema,

  // Admin
  adminSettingsUrl: "/admin/employee-departments",
  showAdminSettings: false,
};
```

#### Étape 2 : Utiliser dans EntitySheet

```typescript
// Dans EntitySheet/index.tsx
case "linkedEmployees":
  return (
    <LinkedEntitiesList
      control={control}
      errors={errors}
      setValue={setValue}
      config={linkedEmployeesConfig}
      currentEntityId={entityData?.id}
      onDeleteDocument={onDeleteDocument}
      userRole={userRole}
      isModalOpen={linkedEmployeesModalOpen}
      setIsModalOpen={setLinkedEmployeesModalOpen}
      removeEntity={(id: string, index: number) => {
        const employees = getValues("employeeCompanies");
        employees[index].isActive = false;
        setValue("employeeCompanies", employees);
      }}
    />
  );
```

#### Étape 3 : Ajouter dans companyConfig

```typescript
sections: [
  // ...
  {
    id: "linkedEmployees",
    title: "Employés",
    color: "#d8d7c3",
    defaultFolded: false,
  },
]
```

### 6.4 Interface LinkedEntity

```typescript
export interface LinkedEntity {
  id?: string;
  dbId?: string;
  isActive?: boolean;
  relationship?: string;

  // Informations personnelles
  civility?: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string | Date;
  birthPlace?: string;
  nationality?: string;
  profession?: string;
  rating?: number;
  info?: string;

  // Contact
  address?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  phone?: string;
  homePhone?: string;
  officePhone?: string;
  email?: string;
  fax?: string;

  // Fichiers
  photo?: File | string | null;
  documents?: Array<{
    id?: string;
    name?: string;
    url?: string;
    file?: File;
  }>;

  // Extensible
  [key: string]: unknown;
}
```

### 6.5 Bloc Responsable (ResponsibleBlock)

Le **ResponsibleBlock** est une section spéciale pour gérer le responsable d'une entité (société, organisation, etc.). Contrairement aux entités liées qui utilisent `LinkedEntitiesList`, le responsable est affiché **directement dans le formulaire** sans modal.

#### Différences entre Responsable et Entités Liées

| Aspect | Responsable | Entités Liées |
|--------|-------------|---------------|
| **Affichage** | Inline dans le formulaire | Liste avec modal |
| **Cardinalité** | Un seul (0 ou 1) | Plusieurs (0 à N) |
| **Champs requis** | Tous optionnels | firstName/lastName requis |
| **Use case** | Contact principal optionnel | Multiples employés/contacts |
| **Composant** | `ResponsibleBlock` | `LinkedEntitiesList` |

#### Exemple d'Implémentation

**Étape 1** : Définir le schema avec champs optionnels

```typescript
// Dans /types/company.ts

// Schema de base pour les champs communs
const baseEmployeeFieldsSchema = z.object({
  civility: z.string().nullish(),
  photo: z.union([z.string(), fileSchema, z.null()]).nullish(),
  birthDate: z.union([z.string(), z.date()]).optional().nullable(),
  // ... autres champs
});

// Schema pour responsable avec firstName/lastName OPTIONNELS
export const responsibleEmployeeSchema = baseEmployeeFieldsSchema
  .extend({
    firstName: z
      .string()
      .nullish()
      .transform((val) => (val ? transform(val) : val)),
    lastName: z
      .string()
      .nullish()
      .transform((val) => (val ? transform(val) : val)),
  })
  .merge(addressFieldsSchema)
  .merge(referenceFieldsSchema);

export type ResponsibleEmployeeFormData = z.infer<typeof responsibleEmployeeSchema>;
```

**Étape 2** : Ajouter dans la configuration

```typescript
// Dans companyConfig.ts
import { responsibleEmployeeSchema } from "@/types/company";

export const companySchema = baseCompanySchema.extend({
  employeeCompanies: z.array(baseEmployeeSchema).optional().default([]),
  responsible: responsibleEmployeeSchema.optional(), // ✅ Tous les champs optionnels
});

sections: [
  // ...
  {
    id: SECTION_IDS.RESPONSIBLE,
    title: "Responsable",
    color: "#166678",
  },
]
```

**Étape 3** : Utiliser dans EntitySheet

```typescript
// Dans EntitySheet/index.tsx
import { ResponsibleBlock } from "./sections/ResponsibleBlock";

case "responsible":
  return (
    <ResponsibleBlock
      control={control}
      register={register}
      errors={errors}
      watch={watch}
      setValue={setValue}
      onDeleteDocument={onDeleteDocument}
      entityType={config.entityType}
    />
  );
```

#### Comportement en Base de Données

Le responsable est stocké dans la même table que les employés avec un flag `isResponsable`:

```typescript
// Dans useEntityForm.ts - Lors du chargement
responsible: (entityData.employeeCompanies as Array<Record<string, unknown>>)
  .find((employee) => employee.isResponsable) || undefined,

// Lors de la soumission
if (data.responsible && Object.keys(data.responsible).some(key =>
  key !== 'documents' && data.responsible[key] !== null && data.responsible[key] !== ''
)) {
  const responsible = {
    ...(data.responsible as Record<string, unknown>),
    isResponsable: true  // ✅ Flag pour identifier le responsable
  };
  allEmployees = [responsible, ...allEmployees];
}
```

```prisma
// Dans le schema Prisma
model EmployeeCompany {
  // ... autres champs
  isActive        Boolean   @default(true)
  isResponsable   Boolean   @default(false)  // ✅ Flag responsable
}
```

#### Avantages du ResponsibleBlock

- ✅ **Formulaire optionnel** : Permet de sauvegarder sans responsable
- ✅ **Affichage inline** : Pas besoin de modal, meilleure UX
- ✅ **Réutilisable** : Utilise `EntityPersonalInformation` et `EntityContactInformation`
- ✅ **Type-safe** : TypeScript garantit la cohérence des types
- ✅ **Validation flexible** : Tous les champs optionnels

#### Notes Importantes

⚠️ **Différence de validation** :
- `linkedEmployeeSchema` : firstName/lastName avec `.min(1)` (requis)
- `responsibleEmployeeSchema` : firstName/lastName avec `.nullish()` (optionnels)

💡 **Quand utiliser ResponsibleBlock vs LinkedEntitiesList** :
- **ResponsibleBlock** : Un seul contact optionnel affiché inline
- **LinkedEntitiesList** : Multiples entités avec modal et gestion de liste

---

## 7. Système de Thèmes et Couleurs

EntitySheet dispose d'un système de thème sophistiqué qui permet de personnaliser les couleurs des labels (`LabelBlock`) par section, offrant ainsi une grande flexibilité visuelle pour différencier les parties d'un formulaire.

### 7.1 Architecture du Système de Thème

**Fichier** : `/components/EntitySheet/configs/themes.ts`

#### Interface EntityTheme

```typescript
export interface EntityTheme {
  // Couleurs des sections (anciennes, pour compatibilité)
  primary: string;
  secondary: string;
  neutral: string;

  // Couleurs des actions
  submit: string;
  submitHover: string;

  // Classes Tailwind pour LabelBlock (par défaut)
  label: string;        // Classe principale
  labelAlt: string;     // Classe alternative

  // 🎨 NOUVEAU : Couleurs par section (optionnel)
  sectionLabels?: {
    [sectionId: string]: string;  // Classe Tailwind pour chaque section
  };
}
```

### 7.2 Couleurs par Section

Le système permet de définir une couleur spécifique pour chaque section d'une entité. Cela permet de créer une hiérarchie visuelle claire dans vos formulaires.

#### Exemple : Thème Company

```typescript
export const ENTITY_THEMES: Record<EntityType, EntityTheme> = {
  company: {
    primary: "#059669",
    secondary: "#D8D7C2",
    neutral: "#ffffff",
    submit: "#047857",
    submitHover: "#065f46",
    label: "bg-emerald-600",      // Couleur par défaut
    labelAlt: "bg-emerald-100",

    // 🎨 Couleurs spécifiques par section
    sectionLabels: {
      companyInfo: "bg-[#0F2E3B]",     // Bleu foncé pour infos société
      linkedClients: "bg-[#d8d7c3]",   // Beige pour clients liés
      linkedEmployees: "bg-[#d8d7c3]", // Beige pour employés liés
      responsible: "bg-[#d8d7c3]",     // Beige pour le responsable
      contact: "bg-emerald-600",       // Vert émeraude pour coordonnées
      commercial: "bg-emerald-600",    // Vert émeraude pour suivi commercial
    },
  },

  supplier: {
    primary: "#8B5CF6",
    secondary: "#ede9fe",
    neutral: "#ffffff",
    submit: "#7C3AED",
    submitHover: "#6D28D9",
    label: "bg-[#d8d7c3]",
    labelAlt: "bg-[#d8d7c3]",

    // 🎨 Couleurs spécifiques par section
    sectionLabels: {
      supplierInfo: "bg-[#0F2E3B]",    // Bleu foncé pour infos fournisseur
      linkedEmployees: "bg-[#d8d7c3]", // Beige pour employés liés
      responsible: "bg-[#d8d7c3]",     // Beige pour le responsable
      contact: "bg-violet-600",        // Violet pour coordonnées
      commercial: "bg-violet-600",     // Violet pour suivi commercial
    },
  },
};
```

### 7.3 Rendu Visuel

Voici comment les couleurs sont appliquées dans un formulaire Company :

```
┌─────────────────────────────────────────────┐
│  INFORMATIONS SOCIÉTÉ (Bleu foncé #0F2E3B) │
│  ┌──────────────┐  ┌──────────────┐        │
│  │ Raison soc.: │  │ SIRET:       │        │
│  └──────────────┘  └──────────────┘        │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  RESPONSABLE (Beige #d8d7c3)               │
│  ┌──────────────┐  ┌──────────────┐        │
│  │ Nom:         │  │ Prénom:      │        │
│  └──────────────┘  └──────────────┘        │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  EMPLOYÉS LIÉS (Beige #d8d7c3)             │
│  ┌──────────────┐  ┌──────────────┐        │
│  │ Nom:         │  │ Prénom:      │        │
│  └──────────────┘  └──────────────┘        │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  COORDONNÉES (Vert émeraude)               │
│  ┌──────────────┐  ┌──────────────┐        │
│  │ Adresse:     │  │ Ville:       │        │
│  └──────────────┘  └──────────────┘        │
└─────────────────────────────────────────────┘
```

### 7.4 Fonction getSectionLabelClasses

Cette fonction est le cœur du système de couleurs par section.

```typescript
/**
 * Génère les classes de label pour une section spécifique
 * Utilise la couleur définie pour la section si elle existe,
 * sinon utilise la couleur par défaut du thème
 */
export const getSectionLabelClasses = (
  theme: EntityTheme,
  sectionId: string,
  alt = false
): { label: string } => {
  // Priorité : couleur spécifique de la section > couleur par défaut
  const colorKey =
    theme.sectionLabels?.[sectionId] ||
    (alt ? theme.labelAlt : theme.label);

  return {
    label: generateLabelClasses(colorKey),
  };
};
```

**Logique de priorité** :
1. Si `sectionLabels[sectionId]` existe → utilise cette couleur
2. Sinon, si `alt = true` → utilise `labelAlt`
3. Sinon → utilise `label` (couleur par défaut)

### 7.5 Gestion de la Forme Diagonale

Les `LabelBlock` ont une forme diagonale caractéristique créée avec un pseudo-élément `::after`. Pour que cette forme ait la même couleur que le fond, le système génère automatiquement les classes appropriées.

#### Fonction generateLabelClasses (interne)

```typescript
const generateLabelClasses = (colorKey: string): string => {
  // Mapping statique pour Tailwind purge
  const classMap: Record<string, string> = {
    "bg-teal-700": "bg-teal-700 after:bg-teal-700",
    "bg-emerald-600": "bg-emerald-600 after:bg-emerald-600",
    "bg-violet-600": "bg-violet-600 after:bg-violet-600",
    "bg-[#d8d7c3]": "bg-[#d8d7c3] after:bg-[#d8d7c3]",
    "bg-[#0F2E3B]": "bg-[#0F2E3B] after:bg-[#0F2E3B]",
    "bg-emerald-100": "bg-emerald-100 after:bg-emerald-100",
    "bg-violet-100": "bg-violet-100 after:bg-violet-100",
    "bg-slate-600": "bg-slate-600 after:bg-slate-600",
    "bg-red-500": "bg-red-500 after:bg-red-500",
    "bg-blue-500": "bg-blue-500 after:bg-blue-500",
    "bg-gray-500": "bg-gray-500 after:bg-gray-500",
  };

  return classMap[colorKey] || `${colorKey} after:${colorKey}`;
};
```

**Important** : Toutes les classes doivent être écrites en dur dans le mapping pour que le système de purge de Tailwind les détecte correctement.

### 7.6 Utilisation dans les Composants

#### Dans DynamicSection

```typescript
const DynamicSection = ({ section, theme, ... }) => {
  // ✅ Récupère les classes basées sur le sectionId
  const labelClasses = getSectionLabelClasses(theme, section.id);

  return (
    <div>
      <LabelBlock className={labelClasses} label="Raison sociale">
        <Input {...register("name")} />
      </LabelBlock>
    </div>
  );
};
```

#### Dans LinkedEntitiesList

```typescript
const LinkedEntitiesList = ({ config, ... }) => {
  const theme = getEntityTheme(config.entityType as EntityType);

  // Déterminer le sectionId approprié
  const fieldArrayNameStr = String(config.fieldArrayName);
  const sectionId = fieldArrayNameStr.includes("linkedClients")
    ? "linkedClients"
    : fieldArrayNameStr.includes("employeeCompanies")
    ? "linkedEmployees"
    : fieldArrayNameStr;

  // ✅ Classes spécifiques à cette section
  const labelClasses = getSectionLabelClasses(theme, sectionId);

  return (
    <LabelBlock className={labelClasses} label="Nom">
      <Input {...register("lastName")} />
    </LabelBlock>
  );
};
```

#### Dans ResponsibleBlock

```typescript
const ResponsibleBlock = ({ entityType, theme: themeProp, ... }) => {
  // Récupérer le thème
  const theme = themeProp || getEntityTheme(entityType as EntityType);

  return (
    <EntityPersonalInformation
      theme={theme}
      sectionId="responsible"  // ✅ Section spécifique
      // ... autres props
    />
  );
};
```

### 7.7 Ajouter une Nouvelle Couleur

**Exemple** : Vous voulez utiliser la couleur `#FF5733` (orange) pour une nouvelle section.

#### Étape 1 : Ajouter au mapping

```typescript
const classMap: Record<string, string> = {
  // ... couleurs existantes
  "bg-[#FF5733]": "bg-[#FF5733] after:bg-[#FF5733]",  // ✅ Nouvelle couleur
};
```

#### Étape 2 : Utiliser dans sectionLabels

```typescript
company: {
  // ...
  sectionLabels: {
    companyInfo: "bg-[#0F2E3B]",
    newSection: "bg-[#FF5733]",  // ✅ Nouvelle section avec orange
    // ...
  },
},
```

### 7.8 Personnalisation Avancée

#### Couleurs Différentes par Type d'Entité

Vous pouvez avoir des couleurs complètement différentes pour chaque type d'entité :

```typescript
const ENTITY_THEMES: Record<EntityType, EntityTheme> = {
  company: {
    sectionLabels: {
      contact: "bg-emerald-600",  // Vert pour company
    },
  },
  supplier: {
    sectionLabels: {
      contact: "bg-violet-600",   // Violet pour supplier
    },
  },
  client: {
    sectionLabels: {
      contact: "bg-teal-700",     // Bleu-vert pour client
    },
  },
};
```

#### Fallback Intelligent

Si aucune couleur n'est définie pour une section, le système utilise automatiquement la couleur par défaut (`label`) :

```typescript
// Section sans couleur spécifique
getSectionLabelClasses(theme, "unknownSection")
// → Retourne theme.label (couleur par défaut)

// Section avec couleur spécifique
getSectionLabelClasses(theme, "companyInfo")
// → Retourne theme.sectionLabels.companyInfo
```

### 7.9 Bonnes Pratiques

#### ✅ À FAIRE

```typescript
// Utiliser des couleurs cohérentes avec la charte graphique
sectionLabels: {
  companyInfo: "bg-[#0F2E3B]",     // Bleu principal
  linkedEmployees: "bg-[#d8d7c3]", // Beige secondaire
}

// Ajouter toutes les nouvelles couleurs au mapping
const classMap = {
  "bg-[#0F2E3B]": "bg-[#0F2E3B] after:bg-[#0F2E3B]",
};

// Passer le theme via props pour flexibilité
<ResponsibleBlock theme={theme} />
```

#### ❌ À ÉVITER

```typescript
// ❌ Ne PAS utiliser de couleurs non mappées
sectionLabels: {
  section: "bg-[#RANDOM]",  // Pas dans le classMap !
}

// ❌ Ne PAS oublier le pseudo-élément after
"bg-red-500": "bg-red-500",  // Manque after:bg-red-500

// ❌ Ne PAS utiliser de concaténation dynamique
const color = `bg-${dynamic}-500`;  // Tailwind purge ne détectera pas
```

### 7.10 Hiérarchie Visuelle Recommandée

Pour une UX optimale, utilisez des couleurs qui créent une hiérarchie claire :

```typescript
company: {
  sectionLabels: {
    // Niveau 1 : Informations principales (couleur forte)
    companyInfo: "bg-[#0F2E3B]",        // Bleu foncé

    // Niveau 2 : Informations secondaires (couleur neutre)
    responsible: "bg-[#d8d7c3]",        // Beige
    linkedEmployees: "bg-[#d8d7c3]",    // Beige

    // Niveau 3 : Coordonnées et actions (couleur accent)
    contact: "bg-emerald-600",          // Vert accent
    commercial: "bg-emerald-600",       // Vert accent
  },
},
```

**Résultat visuel** :
- **Bleu foncé** attire l'œil sur les infos principales
- **Beige** crée une zone secondaire calme
- **Vert accent** met en avant les actions et coordonnées

---

## 8. Concepts Avancés

### 8.1 Validation Zod Avancée

#### Validation Conditionnelle

```typescript
const supplierSchema = z.object({
  type: z.enum(["individual", "company"]),

  // Champs conditionnels selon le type
  siret: z.string().optional(),
  vatNumber: z.string().optional(),
}).refine(
  (data) => {
    // Si c'est une company, SIRET requis
    if (data.type === "company" && !data.siret) {
      return false;
    }
    return true;
  },
  {
    message: "Le SIRET est requis pour une société",
    path: ["siret"],
  }
);
```

#### Validation Email Permissive

```typescript
email: z
  .string()
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    { message: "L'adresse email n'est pas valide" }
  )
  .optional()
```

### 8.2 Champs Conditionnels (dependsOn)

```typescript
{
  name: "hasVAT",
  label: "Assujetti à la TVA ?",
  type: "select",
  options: [
    { label: "Oui", value: "yes" },
    { label: "Non", value: "no" },
  ],
},
{
  name: "vatNumber",
  label: "Numéro TVA",
  type: "text",
  dependsOn: "hasVAT",           // ✅ Dépend de hasVAT
  showWhen: (value) => value === "yes",  // ✅ Affiché si hasVAT = "yes"
}
```

### 8.3 Transformation de Données

#### Dans le Schema

```typescript
export const transformStringField = (val: string) => {
  if (val === "" || val === null || val === undefined) return undefined;
  return val.toLowerCase().trim();
};

const schema = z.object({
  firstName: z.string().transform(transformStringField),
  lastName: z.string().transform(transformStringField),
});
```

#### Avant Soumission

```typescript
const config: EntitySheetConfig = {
  // ...
  transformData: (data) => {
    return {
      ...data,
      // Convertir les dates
      foundingDate: data.foundingDate ? new Date(data.foundingDate) : null,
      // Nettoyer les champs
      phone: data.phone?.replace(/\s/g, ""),
    };
  },
};
```

### 8.4 Gestion des Fichiers

#### Upload de Photo

```typescript
// Dans useEntityForm.ts
const onSubmit = async (data) => {
  const formData = new FormData();

  // Ajouter la photo
  if (photo instanceof File) {
    formData.append("photo", photo);
  }

  // Envoyer au backend
  const response = await fetch(config.apiEndpoint, {
    method: "POST",
    body: formData,
  });
};
```

#### Upload de Documents

```typescript
// Documents multiples
const documents = watch("documents");

documents.forEach((doc) => {
  if (doc.file instanceof File) {
    formData.append("documents", doc.file);
  }
});

// Liste des documents à supprimer
formData.append("documentsToDelete", JSON.stringify(documentsToDelete));
```

### 8.5 Field Arrays Dynamiques

```typescript
const { fields, append, remove } = useFieldArray({
  control,
  name: "certifications",
});

// Ajouter
append({ name: "", issueDate: "", expiryDate: "" });

// Supprimer
remove(index);

// Rendu
fields.map((field, index) => (
  <div key={field.id}>
    <input {...register(`certifications.${index}.name`)} />
  </div>
));
```

---

## 9. Référence API

### 9.1 Types TypeScript

#### EntityType

```typescript
type EntityType = "client" | "company" | "supplier";
```

#### EntitySheetConfig

```typescript
interface EntitySheetConfig {
  entityType: EntityType;
  entityLabel: string;
  schema: z.ZodSchema;
  sections: SectionConfig[];
  apiEndpoint: string;
  apiMethod?: "POST" | "PUT";
  features?: {
    hasLinkedEntities?: boolean;
    hasSecondaryAddresses?: boolean;
    hasCommercial?: boolean;
    hasDocuments?: boolean;
    hasRating?: boolean;
    hasPhoto?: boolean;
    hasButtons?: boolean;
  };
  transformData?: (data: Record<string, unknown>) => Record<string, unknown>;
  defaultValues?: Record<string, unknown>;
  messages?: {
    success?: string;
    error?: string;
  };
}
```

#### SectionConfig

```typescript
interface SectionConfig {
  id: string;
  title: string;
  icon?: ReactNode;
  color?: string;
  fields?: FieldConfig[];
  component?: ComponentType<Record<string, unknown>>;
  visible?: boolean;
  defaultFolded?: boolean;
  actionButton?: ReactNode;
  className?: {
    title?: string;
    container?: string;
  };
}
```

#### FieldConfig

```typescript
interface FieldConfig {
  name: string;
  label: string;
  type: "text" | "email" | "phone" | "date" | "select" | "textarea" | "number" | "file";
  required?: boolean;
  options?: { label: string; value: string }[];
  placeholder?: string;
  icon?: ComponentType<{ className?: string }> | ReactElement;
  className?: {
    container?: string;
    label?: string;
    content?: string;
    containerOuter?: string;
    select?: string;
  };
  hidden?: boolean;
  validation?: z.ZodSchema;
  dependsOn?: string;
  showWhen?: (value: unknown) => boolean;
}
```

#### LinkedEntitiesConfig

```typescript
interface LinkedEntitiesConfig<TFormData extends Record<string, unknown>> {
  entityType: string;
  entityLabel: string;
  entityLabelPlural: string;
  relationshipLabel: string;
  duplicateCheckEndpoint?: string;
  relationTypesEndpoint?: string;
  showPersonalInfo: boolean;
  showContactInfo: boolean;
  showRelationship: boolean;
  showPhoto: boolean;
  fieldArrayName: keyof TFormData;
  duplicateCheckFields: Array<keyof LinkedEntity>;
  validationSchema?: ZodSchema<LinkedEntity>;
  onDuplicateDetected?: (entity: LinkedEntity) => void;
  renderCustomFields?: (props: CustomFieldsRenderProps<TFormData>) => ReactNode;
  adminSettingsUrl?: string;
  showAdminSettings: boolean;
}
```

### 9.2 Props des Composants

#### EntitySheet

```typescript
interface EntitySheetProps {
  config: EntitySheetConfig;
  entityData?: Record<string, unknown>;
  userRole?: string;
}
```

#### LinkedEntitiesList

```typescript
interface LinkedEntitiesListProps<TFormData extends Record<string, unknown>> {
  control: Control<TFormData>;
  errors: FieldErrors<TFormData>;
  setValue: UseFormSetValue<TFormData>;
  config: LinkedEntitiesConfig<TFormData>;
  currentEntityId?: string;
  onDeleteDocument: (id: string) => void;
  userRole?: string;
  isModalOpen: boolean;
  setIsModalOpen: (isOpen: boolean) => void;
  removeEntity: (id: string, index: number) => void;
  companies?: Array<{ label: string; value: string }>;
}
```

### 9.3 Hooks

#### useEntityForm

```typescript
const {
  register,
  control,
  handleSubmit,
  watch,
  getValues,
  setValue,
  errors,
  isSubmitting,
  onSubmit,
  photo,
  setPhoto,
  error,
  success,
  setError,
  setSuccess,
  secondaryAddresses,
  onDeleteDocument,
  onDeleteSecondaryAddress,
} = useEntityForm({ config, entityData });
```

**Retour** :
- `register` : Enregistrer un champ
- `control` : Contrôle pour React Hook Form
- `handleSubmit` : Handler de soumission
- `watch` : Observer les valeurs
- `getValues` : Récupérer les valeurs
- `setValue` : Définir une valeur
- `errors` : Erreurs de validation
- `isSubmitting` : État de soumission
- `onSubmit` : Fonction de soumission
- `photo` : État de la photo
- `setPhoto` : Modifier la photo
- `error` : Message d'erreur
- `success` : État de succès
- `secondaryAddresses` : Field array pour adresses

### 9.4 Utilitaires

#### transformStringField

```typescript
function transformStringField(val: string): string | undefined
```

Transforme une chaîne :
- Trim les espaces
- Convertit en minuscules
- Retourne undefined si vide

#### commonFieldSchemas

```typescript
const commonFieldSchemas = {
  email: ZodSchema,
  phone: ZodSchema,
  required: (message: string) => ZodSchema,
  text: (minLength: number, message?: string) => ZodSchema,
};
```

---

## Conclusion

Vous avez maintenant toutes les connaissances pour :
- ✅ Comprendre l'architecture EntitySheet
- ✅ Créer une nouvelle fiche d'entité
- ✅ Configurer les sections et les champs
- ✅ Gérer les entités liées
- ✅ Contrôler l'ordre d'affichage avec les constants
- ✅ Utiliser les concepts avancés

**Prochaines étapes** :
1. Créer votre première fiche avec le tutoriel Supplier
2. Personnaliser l'affichage avec entityFieldsConfig
3. Ajouter des sections custom si besoin
4. Explorer les concepts avancés

**Ressources** :
- Code source : `/components/EntitySheet/`
- Exemples : `clientConfig.ts`, `companyConfig.ts`
- Types : `/components/EntitySheet/configs/types.ts`
