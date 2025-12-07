# Module Société (Company)

## 1. Vue d'ensemble

Le module Société permet de gérer les entreprises partenaires, clientes ou associées. Il utilise le même système **EntitySheet** que le module Client, avec une configuration adaptée aux informations légales des entreprises.

### Fonctionnalités principales

- Création et édition de fiches société
- Informations légales (SIRET, TVA, RCS, APE)
- Gestion des employés (entités liées)
- Responsable de la société
- Suivi commercial
- Documents attachés

---

## 2. Structure des données

### Modèle Prisma simplifié

```prisma
model Company {
  id              String    @id @default(uuid())
  reference       String    @unique    // Référence unique auto-générée

  // Informations de base
  name            String               // Raison sociale (requis)
  legalForm       String?              // SARL, SAS, SA, etc.
  nationality     String?
  photo           String?              // Logo

  // Informations légales
  siret           String?              // SIRET (14 chiffres)
  vatNumber       String?              // Numéro TVA intracommunautaire
  rcs             String?              // Registre du Commerce
  apeCode         String?              // Code APE/NAF
  capital         Float?               // Capital social
  foundingDate    DateTime?            // Date de création

  // Coordonnées
  address         String?
  postalCode      String?
  city            String?
  country         String?
  phone           String?
  fax             String?
  email           String?

  // Informations complémentaires
  sector          String?              // Secteur d'activité
  website         String?
  description     String?
  rating          Int?      @default(0)

  // Relations
  employees           EmployeeCompany[]    // Employés
  responsible         Employee?            // Responsable principal
  commercialActions   CommercialActionCompany[]
  documents           Document[]
  clients             Client[]             // Clients liés

  // Multi-tenant
  organizationId  String
  createdAt       DateTime  @default(now())
}

model EmployeeCompany {
  id              String    @id @default(uuid())
  companyId       String
  employeeId      String?

  // Informations de l'employé
  civility        String?
  firstName       String
  lastName        String
  birthDate       DateTime?
  nationality     String?
  profession      String?
  position        String?              // Poste dans la société
  email           String?
  phone           String?
  mobile          String?

  // Statut
  isActive        Boolean   @default(true)
  startDate       DateTime?
  endDate         DateTime?

  company         Company   @relation(...)
}
```

### Différences avec Client

| Aspect | Client | Société |
|--------|--------|---------|
| **Entités liées** | Clients adjoints | Employés |
| **Adresses secondaires** | Oui | Non |
| **Informations légales** | Non | Oui (SIRET, TVA, etc.) |
| **Responsable** | Non | Oui |
| **Photo** | Photo personnelle | Logo entreprise |

---

## 3. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/EntitySheet/configs/companyConfig.ts` | Configuration du formulaire |
| `/types/company.ts` | Types et validation Zod |
| `/app/api/company/route.ts` | API REST |
| `/app/[locale]/(protected)/dashboard/suppliers/` | Pages (partagées avec Fournisseur) |

---

## 4. Configuration EntitySheet

### 4.1 Fichier de configuration

**Fichier :** `/components/EntitySheet/configs/companyConfig.ts`

```typescript
export const companyConfig: EntitySheetConfig = {
  entityType: "company",
  entityLabel: "Société",
  schema: companySchema,
  apiEndpoint: "/api/company",
  theme: ENTITY_THEMES.company,

  features: {
    hasLinkedEntities: true,      // Pour les employés
    hasSecondaryAddresses: false, // Pas d'adresses secondaires
    hasCommercial: true,          // Suivi commercial
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true,               // Logo
    hasButtons: true,
  },

  sections: [
    {
      id: "companyInfo",
      title: "Informations de la société",
      color: "#ffffff",
      fields: [
        // Forme juridique
        {
          name: "legalForm",
          label: "Type",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "SARL", value: "SARL" },
            { label: "SAS", value: "SAS" },
            { label: "SA", value: "SA" },
            { label: "SNC", value: "SNC" },
            { label: "Auto-entrepreneur", value: "AUTO" },
            { label: "Association", value: "ASSO" },
            { label: "Autre", value: "AUTRE" },
          ],
        },
        // Nom (requis)
        {
          name: "name",
          label: "Nom",
          type: "text",
          required: true,
          placeholder: "Nom de la société",
        },
        // Informations légales
        { name: "siret", label: "Siret", type: "text" },
        { name: "vatNumber", label: "TVA", type: "text" },
        { name: "rcs", label: "RCS", type: "text" },
        { name: "apeCode", label: "APE", type: "text" },
        { name: "capital", label: "Capital", type: "number" },
        // Coordonnées
        { name: "address", label: "Adresse", type: "text" },
        { name: "postalCode", label: "Code postal", type: "text" },
        { name: "city", label: "Ville", type: "text" },
        { name: "country", label: "Pays", type: "select" },
        // Autres
        { name: "sector", label: "Secteur d'activité", type: "text" },
        { name: "website", label: "Site web", type: "text" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "rating", label: "Note", type: "number" },
      ],
    },
    {
      id: SECTION_IDS.RESPONSIBLE,
      title: "Responsable",
      color: "#166678",
    },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial de l'entreprise",
      color: "#166678",
    },
    {
      id: "linkedEmployees",
      title: "Employés",
      color: "#d8d7c3",
    },
  ],

  messages: {
    success: "Société enregistrée avec succès",
    error: "Erreur lors de l'enregistrement de la société",
  },
};
```

---

## 5. Validation

### 5.1 Validation Frontend (Zod)

**Fichier :** `/types/company.ts`

```typescript
// Schéma pour les informations légales
const legalInformationSchema = z.object({
  legalForm: z.string().nullish(),
  siret: z.string().nullish(),
  vatNumber: z.string().nullish(),
  rcs: z.string().nullish(),
  apeCode: z.string().nullish(),
  capital: z.union([z.number(), z.nan()]).optional().nullable(),
  foundingDate: z.union([z.string(), z.date()]).optional().nullable(),
});

// Schéma pour les coordonnées
const companyContactSchema = z.object({
  address: z.string().nullish(),
  postalCode: z.string().nullish(),
  city: z.string().nullish(),
  country: z.string().nullish(),
  phone: z.string().nullish(),
  fax: z.string().nullish(),
  email: z.string().email("Email invalide").or(z.literal("")).nullish(),
});

// Schéma pour un employé (firstName/lastName requis)
export const employeeSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  civility: z.string().nullish(),
  firstName: z.string().min(1, "Le prénom est requis").transform(transform),
  lastName: z.string().min(1, "Le nom est requis").transform(transform),
  birthDate: z.union([z.string(), z.date()]).optional().nullable(),
  nationality: z.string().nullish(),
  profession: z.string().nullish(),
  position: z.string().nullish(),      // Poste
  email: z.string().email().or(z.literal("")).nullish(),
  phone: z.string().nullish(),
  mobile: z.string().nullish(),
  isActive: z.boolean().default(true),
  startDate: z.union([z.string(), z.date()]).optional().nullable(),
  endDate: z.union([z.string(), z.date()]).optional().nullable(),
  rating: z.number().min(0).max(5).default(0),
  documents: z.array(documentSchema).optional().default([]),
});

// Schéma pour le responsable (firstName/lastName optionnels)
export const responsibleEmployeeSchema = z.object({
  // Mêmes champs mais firstName/lastName optionnels
  firstName: z.string().nullish().transform((val) => val ? transform(val) : val),
  lastName: z.string().nullish().transform((val) => val ? transform(val) : val),
  // ... autres champs
});

// Schéma principal de la société
export const companySchema = z.object({
  id: z.string().optional(),

  // Seul champ requis
  name: z.string().min(1, "La raison sociale est requise").transform(transform),

  nationality: z.string().nullish(),
  photo: z.union([z.string(), fileSchema, z.null()]).optional(),

  // Informations légales (tous optionnels)
  ...legalInformationSchema.shape,

  // Coordonnées (tous optionnels)
  ...companyContactSchema.shape,

  // Informations complémentaires
  sector: z.string().nullish(),
  website: z.string().url("URL invalide").or(z.literal("")).nullish(),
  description: z.string().nullish(),
  rating: z.number().min(0).max(5).default(0),

  // Relations
  documents: z.array(documentSchema).optional().default([]),
  employees: z.array(employeeSchema).optional().default([]),
  responsible: responsibleEmployeeSchema.optional(),
});

export type CompanyFormData = z.infer<typeof companySchema>;
```

### 5.2 Différences de validation Client vs Société

| Champ | Client | Société |
|-------|--------|---------|
| Nom | `firstName` + `lastName` requis | `name` requis |
| Adresse | Requise | Optionnelle |
| Code postal | Requis | Optionnel |
| Ville | Requise | Optionnelle |
| Pays | Requis | Optionnel |

---

## 6. Flux de données

### Création d'une société

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit le formulaire EntitySheet avec companyConfig           │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ENTITYSHEET COMPONENT                         │
│                                                                  │
│  Sections rendues:                                               │
│  1. Informations de la société (champs)                          │
│  2. Responsable (employé spécial)                                │
│  3. Suivi commercial                                             │
│  4. Employés (LinkedEntitiesList)                                │
└───────────────────────────┬─────────────────────────────────────┘
                            │ onSubmit()
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               POST /api/company                                  │
│                                                                  │
│  entityService.create("company", input, orgId, userId)          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              entityCreateService.create()                        │
│                                                                  │
│  1. Upload logo si présent                                       │
│  2. db.company.create({                                         │
│       data: {                                                    │
│         name,                                                    │
│         ...legalInfo,                                            │
│         ...contactInfo,                                          │
│         organizationId,                                          │
│         reference: generateReference(),                          │
│       }                                                          │
│     })                                                           │
│  3. Créer employés via employeeCompanies                        │
│  4. Créer responsable si fourni                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. Gestion des employés

### Employés vs Clients adjoints

| Aspect | Clients adjoints | Employés |
|--------|------------------|----------|
| **Champ clé** | `relationship` (Conjoint, Enfant...) | `position` (Poste) |
| **Validation** | Relation requise | Position optionnelle |
| **Dates** | Non | `startDate`, `endDate` |
| **Statut** | `isActive` | `isActive` |

### Structure d'un employé

```typescript
interface Employee {
  // Identifiants
  id?: string;
  dbId?: string;

  // Informations personnelles
  civility?: string;
  firstName: string;   // Requis
  lastName: string;    // Requis
  birthDate?: Date;
  nationality?: string;
  profession?: string;

  // Informations professionnelles
  position?: string;   // Poste dans l'entreprise
  email?: string;
  phone?: string;
  mobile?: string;

  // Statut
  isActive: boolean;
  startDate?: Date;    // Date d'entrée
  endDate?: Date;      // Date de sortie

  // Autres
  rating?: number;
  documents?: Document[];
}
```

---

## 8. Points d'attention

### Erreurs courantes

1. **Oublier le nom de la société**
   ```typescript
   // ERREUR: name requis
   {
     legalForm: "SARL",
     siret: "12345678901234",
   }

   // CORRECT
   {
     name: "Ma Société",
     legalForm: "SARL",
     siret: "12345678901234",
   }
   ```

2. **Format du site web**
   ```typescript
   // ERREUR: URL invalide
   { website: "monsiteweb" }

   // CORRECT
   { website: "https://monsiteweb.com" }
   // OU vide
   { website: "" }
   ```

3. **Employé sans nom**
   ```typescript
   // ERREUR: firstName et lastName requis pour les employés
   employees: [{
     position: "Directeur",
     email: "directeur@societe.com",
   }]

   // CORRECT
   employees: [{
     firstName: "Jean",
     lastName: "Dupont",
     position: "Directeur",
     email: "directeur@societe.com",
   }]
   ```

### Bonnes pratiques

1. **Responsable optionnel**
   - Le responsable peut être sauvegardé partiellement
   - Contrairement aux employés, `firstName`/`lastName` sont optionnels

2. **Utiliser les formes juridiques prédéfinies**
   - SARL, SAS, SA, SNC, AUTO, ASSO, AUTRE

3. **Documents séparés**
   - Les documents de la société ≠ documents des employés

---

## 9. Exemple de code

### Création d'une société

```typescript
// Page de création
import EntitySheet from "@/components/EntitySheet";
import { companyConfig } from "@/components/EntitySheet/configs/companyConfig";

export default function NewCompanyPage() {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Nouvelle société</h1>
      <EntitySheet config={companyConfig} />
    </div>
  );
}
```

### Données d'exemple

```typescript
const companyData = {
  // Requis
  name: "Voyages Plus SARL",

  // Informations légales
  legalForm: "SARL",
  siret: "12345678901234",
  vatNumber: "FR12345678901",
  rcs: "Paris B 123 456 789",
  apeCode: "7912Z",
  capital: 50000,

  // Coordonnées
  address: "123 Avenue des Voyages",
  postalCode: "75001",
  city: "Paris",
  country: "FR",
  phone: "+33 1 23 45 67 89",
  email: "contact@voyagesplus.fr",
  website: "https://voyagesplus.fr",

  // Autres
  sector: "Tourisme",
  rating: 4,
  description: "Agence de voyage spécialisée...",

  // Responsable
  responsible: {
    firstName: "Marie",
    lastName: "Martin",
    position: "Directrice",
    email: "m.martin@voyagesplus.fr",
  },

  // Employés
  employees: [
    {
      firstName: "Pierre",
      lastName: "Durand",
      position: "Commercial",
      email: "p.durand@voyagesplus.fr",
      isActive: true,
    },
  ],
};
```

---

## 10. Debugging du module Société

### 10.1 Relation avec le module Client

Le module Société réutilise **EntitySheet** comme le module Client, mais avec des différences de validation.

```typescript
// Client : plusieurs champs requis
// - firstName, lastName, address, postalCode, city, country

// Société : seul 'name' est requis
// - Tous les autres champs sont optionnels
```

### 10.2 Fichiers clés

| Fichier | Rôle |
|---------|------|
| `/components/EntitySheet/configs/companyConfig.ts` | Configuration |
| `/types/company.ts` | Schéma Zod |
| `/services/entity/entity.service.ts` | Service partagé |

### 10.3 Erreurs courantes

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Nom requis" | `name` vide | Remplir le nom de la société |
| "URL invalide" | Format website incorrect | Utiliser `https://...` ou laisser vide |
| "Email invalide" | Format email incorrect | Corriger ou laisser vide |

### 10.4 Debug des employés vs responsable

```typescript
// Les employés ont firstName/lastName REQUIS
data.employees?.forEach((emp, i) => {
  console.log(`[Employee ${i}]`, {
    firstName: emp.firstName,  // Requis!
    lastName: emp.lastName,    // Requis!
    position: emp.position,
    isValid: emp.firstName && emp.lastName
  });
});

// Le responsable a firstName/lastName OPTIONNELS
console.log('[Responsible]', {
  firstName: data.responsible?.firstName,  // Optionnel
  lastName: data.responsible?.lastName,    // Optionnel
  position: data.responsible?.position
});
```

### 10.5 Différences de validation avec Client

```typescript
// Comparer les champs requis
console.log('[Company vs Client]', {
  companyRequired: ['name'],
  clientRequired: ['firstName', 'lastName', 'address', 'postalCode', 'city', 'country']
});

// Vérifier que name est présent
if (!data.name) {
  console.error('[Company] ERREUR: name est requis!');
}
```
