# Module Fournisseur (Supplier)

## 1. Vue d'ensemble

Le module Fournisseur est une **extension du module Société** avec un champ supplémentaire : la **catégorie**. Il permet de gérer les fournisseurs de l'agence (compagnies aériennes, hôtels, etc.).

### Fonctionnalités

Toutes les fonctionnalités de Société, plus :
- **Catégorie de fournisseur** : Classification du type de fournisseur

### Relation avec le module Société

```
┌─────────────────────────────────────────────────────────────────┐
│                    SUPPLIER = COMPANY + CATEGORY                 │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              companySchema (tous les champs)            │    │
│  │  - name, legalForm, siret, vatNumber, etc.             │    │
│  │  - employees, responsible, documents                    │    │
│  └────────────────────────────────────────────────────────┘    │
│                            +                                     │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              supplierCategorySchema                     │    │
│  │  - category: "compagnie_aerienne" | "hotel" | "autre"  │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Structure des données

### Extension du modèle Company

```prisma
model Supplier {
  // Hérite de tous les champs de Company
  id              String    @id @default(uuid())
  reference       String    @unique
  name            String
  legalForm       String?
  siret           String?
  vatNumber       String?
  // ... tous les autres champs de Company

  // Champ spécifique au Fournisseur
  category        String?   // "compagnie_aerienne", "hotel", "autre"

  // Relations (mêmes que Company)
  employees           EmployeeCompany[]
  responsible         Employee?
  commercialActions   CommercialActionSupplier[]
  documents           Document[]

  organizationId  String
}
```

### Catégories disponibles

| Valeur | Label | Description |
|--------|-------|-------------|
| `compagnie_aerienne` | Compagnie aérienne | Airlines, transporteurs aériens |
| `hotel` | Hôtel | Hébergements, chaînes hôtelières |
| `autre` | Autre | Autres types de fournisseurs |

---

## 3. Fichiers importants

| Fichier | Rôle |
|---------|------|
| `/components/EntitySheet/configs/supplierConfig.ts` | Configuration du formulaire |
| `/types/supplier.ts` | Types et validation Zod |
| `/app/api/supplier/route.ts` | API REST |
| `/app/[locale]/(protected)/dashboard/suppliers/` | Pages (partagées avec Société) |

---

## 4. Configuration EntitySheet

### 4.1 Différences avec companyConfig

**Fichier :** `/components/EntitySheet/configs/supplierConfig.ts`

```typescript
export const supplierConfig: EntitySheetConfig = {
  entityType: "supplier",         // Différent de "company"
  entityLabel: "Fournisseur",     // Différent de "Société"
  schema: supplierSchema,         // Schéma étendu avec category
  apiEndpoint: "/api/supplier",   // Endpoint différent
  theme: ENTITY_THEMES.supplier,  // Thème violet (vs bleu pour company)

  features: {
    // Identique à company
    hasLinkedEntities: true,
    hasSecondaryAddresses: false,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true,
    hasButtons: true,
  },

  sections: [
    {
      id: SECTION_IDS.SUPPLIER_INFO,  // ID différent
      title: "Informations du fournisseur",
      color: "#ffffff",
      fields: [
        // NOUVEAU: Champ catégorie en premier
        {
          name: "category",
          label: "Catégorie",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "Compagnie aérienne", value: "compagnie_aerienne" },
            { label: "Hôtel", value: "hotel" },
            { label: "Autre", value: "autre" },
          ],
        },
        // Puis tous les champs de company
        { name: "legalForm", label: "Type de société", type: "select", ... },
        { name: "name", label: "Nom", type: "text", required: true },
        // ... reste identique à companyConfig
      ],
    },
    // Sections identiques à company
    {
      id: SECTION_IDS.RESPONSIBLE,
      title: "Responsable",
      color: "#8B5CF6",  // Violet (vs bleu pour company)
    },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial du fournisseur",
      color: "#8B5CF6",
    },
    {
      id: "linkedEmployees",
      title: "Employés",
      color: "#ede9fe",  // Violet clair
    },
  ],

  messages: {
    success: "Fournisseur enregistré avec succès",
    error: "Erreur lors de l'enregistrement du fournisseur",
  },
};
```

---

## 5. Validation

### 5.1 Validation Frontend (Zod)

**Fichier :** `/types/supplier.ts`

```typescript
// Import du schéma Company comme base
import { companySchema } from "./company";

// Schéma pour la catégorie
const supplierCategorySchema = z.object({
  category: z.string().nullish(),  // Optionnel
});

// Schéma Supplier = Company + Category
export const supplierSchema = companySchema.extend({
  ...supplierCategorySchema.shape,
});

export type SupplierFormData = z.infer<typeof supplierSchema>;
```

### 5.2 Héritage des validations

Le schéma supplier **hérite** de toutes les validations de company :

```typescript
// Ces validations viennent de companySchema
{
  name: z.string().min(1, "La raison sociale est requise"),
  website: z.string().url("URL invalide").or(z.literal("")).nullish(),
  email: z.string().email("Email invalide").or(z.literal("")).nullish(),
  rating: z.number().min(0).max(5).default(0),
  employees: z.array(employeeSchema),  // firstName/lastName requis
  responsible: responsibleEmployeeSchema,  // firstName/lastName optionnels
}

// + Validation ajoutée par supplier
{
  category: z.string().nullish(),  // Optionnel
}
```

---

## 6. Flux de données

Le flux est **identique** à celui de Société, avec l'endpoint et le type différents :

```
┌─────────────────────────────────────────────────────────────────┐
│                      UTILISATEUR                                 │
│  Remplit le formulaire EntitySheet avec supplierConfig          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               POST /api/supplier                                 │
│                                                                  │
│  entityService.create("supplier", input, orgId, userId)         │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                       POSTGRESQL                                 │
│  INSERT INTO "Supplier" (name, category, ...)                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. Comparaison Société vs Fournisseur

### Tableau récapitulatif

| Aspect | Société | Fournisseur |
|--------|---------|-------------|
| **entityType** | `"company"` | `"supplier"` |
| **Endpoint** | `/api/company` | `/api/supplier` |
| **Thème** | Bleu (#166678) | Violet (#8B5CF6) |
| **Catégorie** | Non | Oui |
| **Schéma base** | `companySchema` | `companySchema.extend({category})` |
| **Champ requis** | `name` | `name` |
| **Employés** | Oui | Oui |
| **Responsable** | Oui | Oui |

### Quand utiliser Société vs Fournisseur ?

| Type d'entité | Module à utiliser |
|---------------|-------------------|
| Client entreprise | Société |
| Partenaire commercial | Société |
| Compagnie aérienne | **Fournisseur** |
| Hôtel / Chaîne | **Fournisseur** |
| Autocariste | **Fournisseur** |
| Réceptif local | **Fournisseur** |

---

## 8. Points d'attention

### Erreurs courantes

1. **Oublier que c'est une extension de Company**
   ```typescript
   // Les mêmes règles que Company s'appliquent
   // Par exemple, employees requiert firstName/lastName
   ```

2. **Catégorie mal formatée**
   ```typescript
   // ERREUR: Valeur non reconnue
   { category: "airline" }

   // CORRECT: Utiliser les valeurs du select
   { category: "compagnie_aerienne" }
   ```

### Bonnes pratiques

1. **Toujours catégoriser les fournisseurs**
   - Même si optionnel, la catégorie aide au filtrage

2. **Réutiliser le code de Company**
   ```typescript
   // Le schéma supplier étend company
   import { companySchema } from "./company";
   export const supplierSchema = companySchema.extend({ category });
   ```

---

## 9. Exemple de code

### Création d'un fournisseur

```typescript
// Page de création
import EntitySheet from "@/components/EntitySheet";
import { supplierConfig } from "@/components/EntitySheet/configs/supplierConfig";

export default function NewSupplierPage() {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Nouveau fournisseur</h1>
      <EntitySheet config={supplierConfig} />
    </div>
  );
}
```

### Données d'exemple

```typescript
// Compagnie aérienne
const airlineSupplier = {
  category: "compagnie_aerienne",
  name: "Air France",
  legalForm: "SA",
  siret: "55209698101555",
  vatNumber: "FR75552096981",
  address: "45 rue de Paris",
  postalCode: "95747",
  city: "Roissy CDG",
  country: "FR",
  website: "https://www.airfrance.fr",
  sector: "Transport aérien",
  rating: 4,
};

// Hôtel
const hotelSupplier = {
  category: "hotel",
  name: "Accor Hotels",
  legalForm: "SA",
  website: "https://www.accor.com",
  sector: "Hôtellerie",
  rating: 5,
};

// Autre
const otherSupplier = {
  category: "autre",
  name: "Réceptif Tunisie",
  legalForm: "SARL",
  country: "TN",
  sector: "Réceptif",
};
```

---

## 10. API

### Endpoints

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/supplier` | Liste des fournisseurs |
| GET | `/api/supplier/[id]` | Détail d'un fournisseur |
| GET | `/api/supplier/search?q=...` | Recherche |
| POST | `/api/supplier` | Création |
| PUT | `/api/supplier/[id]` | Mise à jour |
| DELETE | `/api/supplier/[id]` | Suppression |

### Recherche

```typescript
// Recherche sur les mêmes champs que Company
// + possibilité de filtrer par catégorie
GET /api/supplier/search?q=air&category=compagnie_aerienne
```

---

## 11. Debugging du module Fournisseur

### 11.1 Extension de Company

Le module Fournisseur **étend** le module Société. Les mêmes règles s'appliquent, plus la catégorie.

```typescript
// Supplier = Company + category
import { companySchema } from "@/types/company";
export const supplierSchema = companySchema.extend({
  category: z.string().nullish()
});
```

### 11.2 Fichiers clés

| Fichier | Rôle |
|---------|------|
| `/components/EntitySheet/configs/supplierConfig.ts` | Configuration (thème violet) |
| `/types/supplier.ts` | Schéma étendu avec category |
| `/app/api/supplier/route.ts` | Endpoint différent de /api/company |

### 11.3 Erreurs courantes

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Catégorie invalide" | Valeur non reconnue | Utiliser: compagnie_aerienne, hotel, autre |
| Confusion d'endpoint | Mauvaise API | Company: `/api/company`, Supplier: `/api/supplier` |

### 11.4 Debug de la catégorie

```typescript
// Valeurs valides de catégorie
const validCategories = ['compagnie_aerienne', 'hotel', 'autre'];

console.log('[Supplier] Category check:', {
  category: data.category,
  isValid: validCategories.includes(data.category),
  validOptions: validCategories
});

// Erreur courante : utiliser "airline" au lieu de "compagnie_aerienne"
if (data.category === 'airline') {
  console.error('[Supplier] ERREUR: Utiliser "compagnie_aerienne" pas "airline"');
}
```

### 11.5 Vérifier l'endpoint utilisé

```typescript
// Dans la config EntitySheet
console.log('[Supplier] Config:', {
  endpoint: supplierConfig.apiEndpoint,  // Doit être "/api/supplier"
  entityType: supplierConfig.entityType,  // Doit être "supplier"
  theme: supplierConfig.theme  // Violet vs bleu pour company
});

// S'assurer de ne pas mélanger les endpoints
// Company: /api/company
// Supplier: /api/supplier
```
