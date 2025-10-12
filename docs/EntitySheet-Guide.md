# Guide du système EntitySheet

## Vue d'ensemble

Le système EntitySheet est une architecture complète full-stack permettant de gérer différents types d'entités (Client, Société, Fournisseur) de manière générique sans duplication de code. Il combine une interface utilisateur flexible avec une architecture backend robuste basée sur le pattern Factory.

## Architecture globale

### Backend
- **EntityFactory** : Pattern Factory pour gérer les modèles Prisma de manière polymorphe
- **Services génériques** : `EntityService`, `EntityCreateService`, `EntityUpdateService`
- **Repository** : Couche d'accès aux données avec `queries.ts` et `mutations.ts`
- **Utilitaires** : Gestion des fichiers, références, validations

### Frontend
- **EntitySheet** : Composant React polymorphe configurable
- **Configurations** : Définition des types d'entités et leurs comportements
- **Hooks** : Logique métier réutilisable

## Structure complète du système

### Frontend
```
/components/EntitySheet/
├── index.tsx                    # Composant principal polymorphe
├── configs/                     # Configurations pour chaque type d'entité
│   ├── index.ts                # Export central et helper functions
│   ├── types.ts                # Types TypeScript
│   ├── clientConfig.ts         # Configuration pour clients
│   ├── companyConfig.ts        # Configuration pour sociétés
│   └── supplierConfig.ts       # Configuration pour fournisseurs
├── sections/                    # Sections réutilisables (à créer)
└── hooks/
    └── useEntityForm.ts        # Hook pour la logique de formulaire
```

### Backend
```
/lib/entity/
├── entityFactory.ts            # Factory pattern pour les modèles Prisma
├── reference.ts               # Génération des références uniques
├── request.ts                 # Fonctions utilitaires (validation, etc.)
└── utils/
    └── fileManager.ts         # Gestion des fichiers et documents

/services/entity/
├── entity.service.ts          # Service principal (orchestrateur)
├── entityCreate.service.ts    # Service de création
└── entityUpdate.service.ts    # Service de mise à jour

/repository/entity/
├── queries.ts                 # Requêtes de lecture
└── mutations.ts              # Opérations d'écriture

/types/
├── entity.ts                  # Types génériques pour les entités
└── client.ts                  # Types spécifiques client (exemple)
```

## Architecture Backend

### EntityFactory

L'`EntityFactory` est le cœur du système backend. Il permet de gérer différents types d'entités de manière générique :

```typescript
// /lib/entity/entityFactory.ts

const entityConfigurations: Record<EntityType, EntityConfig> = {
  client: {
    entityType: "client",
    tableName: "client",
    referencePrefix: "CLI",
    features: {
      hasLinkedEntities: true,
      hasSecondaryAddresses: true,
      hasDocuments: true,
      hasPhoto: true,
      hasRating: true,
      hasCommercialTracking: true,
    },
    validation: {
      mainSchema: clientSchema,
      linkedSchema: linkedClientSchema,
      secondaryAddressSchema: secondaryAddressSchema,
    },
  },
  // Ajoutez d'autres types d'entités ici
};

// Utilisation
const factory = new EntityFactory(prisma);
const model = factory.getModel("client");
const config = factory.getConfig("client");
```

### Services

#### EntityService (Orchestrateur)
```typescript
// /services/entity/entity.service.ts

class EntityService {
  async create(entityType: EntityType, input: EntityFormData, userId: string) {
    // Délègue à EntityCreateService
  }

  async update(entityType: EntityType, entityId: string, input: EntityFormDataExtended, userId: string) {
    // Délègue à EntityUpdateService
  }

  async getById(entityType: EntityType, entityId: string) {
    // Récupère une entité par ID
  }

  async search(entityType: EntityType, params: EntitySearchParams) {
    // Recherche des entités
  }
}
```

#### EntityCreateService
Gère la création complète d'une entité avec :
- Validation des données
- Génération de référence unique
- Upload de photo
- Création des adresses secondaires
- Création des entités liées
- Gestion des documents

#### EntityUpdateService
Gère la mise à jour complète d'une entité avec :
- Validation des accès
- Mise à jour des données principales
- Gestion des fichiers (photo, documents)
- Mise à jour des relations (adresses, entités liées)

### Repository Pattern

```typescript
// /repository/entity/queries.ts
export async function findEntityById(entityType: EntityType, id: string) {
  const factory = new EntityFactory();
  const model = factory.getModel(entityType);
  return model.findUnique({ where: { id } });
}

// /repository/entity/mutations.ts
export async function createEntity(entityType: EntityType, data: any) {
  const factory = new EntityFactory();
  const model = factory.getModel(entityType);
  return model.create({ data });
}
```

### Types TypeScript

```typescript
// /types/entity.ts

// Type d'entité (extensible)
export type EntityType = "client"; // | "company" | "supplier"

// Configuration d'une entité
export interface EntityConfig {
  entityType: EntityType;
  tableName: string;
  referencePrefix: string;
  features: {
    hasLinkedEntities: boolean;
    hasSecondaryAddresses: boolean;
    hasDocuments: boolean;
    hasPhoto: boolean;
    hasRating?: boolean;
    hasCommercialTracking?: boolean;
  };
  validation: {
    mainSchema: z.ZodSchema;
    linkedSchema?: z.ZodSchema;
    secondaryAddressSchema?: z.ZodSchema;
  };
}

// Types pour les opérations
export interface EntityFormDataExtended extends EntityFormData {
  photoFile?: File | null;
  documentFiles?: (File | string)[];
  documentsToDelete?: string[];
  secondaryAddressesToDelete?: string[];
}
```

## Utilisation Frontend

### 1. Utilisation simple avec le wrapper (compatibilité)

Pour maintenir la compatibilité avec le code existant, utilisez le wrapper :

```tsx
import ClientSheetWrapper from "@/components/ClientSheet/ClientSheetWrapper";

// Utilisation identique à l'ancien ClientSheet
<ClientSheetWrapper client={clientData} userRole="USER" />
```

### 2. Utilisation directe d'EntitySheet

Pour utiliser directement le nouveau système :

```tsx
import EntitySheet from "@/components/EntitySheet";
import { clientConfig, companyConfig, supplierConfig } from "@/components/EntitySheet/configs";

// Pour un client
<EntitySheet config={clientConfig} entityData={data} userRole="USER" />

// Pour une société
<EntitySheet config={companyConfig} entityData={data} userRole="USER" />

// Pour un fournisseur
<EntitySheet config={supplierConfig} entityData={data} userRole="USER" />
```

### 3. Chargement dynamique par type

```tsx
import EntitySheet from "@/components/EntitySheet";
import { getConfigByType } from "@/components/EntitySheet/configs";

const MyComponent = ({ entityType, data }) => {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    getConfigByType(entityType).then(setConfig);
  }, [entityType]);

  if (!config) return <Loading />;

  return <EntitySheet config={config} entityData={data} />;
};
```

## Ajouter un nouveau type d'entité

### Étape 1 : Configuration Backend

#### 1.1 Ajouter le type dans les types
```typescript
// /types/entity.ts
export type EntityType = "client" | "company"; // Ajouter "company"
```

#### 1.2 Configurer dans EntityFactory
```typescript
// /lib/entity/entityFactory.ts
const entityConfigurations: Record<EntityType, EntityConfig> = {
  client: { /* ... */ },
  company: {
    entityType: "company",
    tableName: "company",
    referencePrefix: "CMP",
    features: {
      hasLinkedEntities: false,
      hasSecondaryAddresses: true,
      hasDocuments: true,
      hasPhoto: true,
    },
    validation: {
      mainSchema: companySchema,
      secondaryAddressSchema: secondaryAddressSchema,
    },
  },
};

// Ajouter le model getter
const modelGetters: Record<EntityType, (prisma: PrismaClient) => EntityModel> = {
  client: (prisma) => prisma.client,
  company: (prisma) => prisma.company, // Nouveau
};
```

#### 1.3 Créer le modèle Prisma
```prisma
// /prisma/schema/company.prisma
model Company {
  id                String    @id @default(uuid())
  reference         String    @unique
  name              String
  address           String
  postalCode        String
  city              String
  country           String
  email             String?
  phone             String?
  photo             String?
  organizationId    String
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  organization      Organization @relation(fields: [organizationId], references: [id])
  documents         Document[]
  secondaryAddresses SecondaryAddress[]
}
```

### Étape 2 : Configuration Frontend

Créez un nouveau fichier dans `/components/EntitySheet/configs/` :

```typescript
// companyConfig.ts
import { z } from "zod";
import { EntitySheetConfig } from "./types";

// Définir le schema de validation
export const companySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Le nom est requis"),
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  // ... autres champs
});

// Définir la configuration
export const companyConfig: EntitySheetConfig = {
  entityType: "company",
  entityLabel: "Société",
  schema: companySchema,
  apiEndpoint: "/api/entity/company",
  features: {
    hasDocuments: true,
    hasSecondaryAddresses: true,
    hasPhoto: true,
  },
  sections: [
    {
      id: "info",
      title: "Informations société",
      fields: [
        {
          name: "name",
          label: "Raison sociale",
          type: "text",
          required: true,
        },
        // ... autres champs
      ],
    },
    // ... autres sections
  ],
  messages: {
    success: "Société enregistrée avec succès",
    error: "Erreur lors de l'enregistrement",
  },
};
```

### Étape 3 : API Endpoints

Créer les endpoints API :

```typescript
// /app/api/entity/[type]/route.ts

export async function POST(
  request: Request,
  { params }: { params: { type: string } }
) {
  const entityType = params.type as EntityType;
  const data = await request.json();

  const result = await entityService.create(entityType, data, userId);
  return NextResponse.json(result);
}

export async function PUT(
  request: Request,
  { params }: { params: { type: string } }
) {
  const entityType = params.type as EntityType;
  const { id, ...data } = await request.json();

  const result = await entityService.update(entityType, id, data, userId);
  return NextResponse.json(result);
}
```

## Features disponibles

Les features contrôlent quelles fonctionnalités sont disponibles pour chaque type d'entité :

```typescript
features: {
  hasLinkedEntities: true,     // Entités liées (clients adjoints)
  hasSecondaryAddresses: true,  // Adresses secondaires
  hasCommercialTracking: true,  // Suivi commercial
  hasDocuments: true,           // Gestion des documents
  hasRating: true,              // Système de notation
  hasPhoto: true,               // Photo/Logo
}
```

## Gestion des fichiers

Le système gère automatiquement :
- **Photos** : Upload vers Firebase Storage, compression automatique
- **Documents** : Support multi-fichiers, suivi en base de données
- **Suppression** : Nettoyage automatique des anciens fichiers

```typescript
// Upload de photo
await deleteAndUploadPhoto({
  photoFile: file,
  entityId: "xxx",
  entityType: "client",
  createdBy: userId,
});

// Upload de documents
await deleteAndUploadDocuments({
  documentFiles: files,
  documentsToDelete: ["doc-id-1", "doc-id-2"],
  entityId: "xxx",
  entityType: "client",
  createdBy: userId,
  prisma,
});
```

## Validation et sécurité

### Validation des données
- Validation Zod côté frontend et backend
- Schemas partagés pour la cohérence
- Messages d'erreur localisés

### Sécurité
- Vérification des permissions via `validateEntityAccess`
- Isolation par `organizationId`
- Transactions Prisma pour l'intégrité des données

## Patterns et bonnes pratiques

### Utilisation du Factory Pattern
```typescript
// Toujours utiliser le factory pour accéder aux modèles
const factory = new EntityFactory(prisma);
const model = factory.getModel(entityType);

// Pour les transactions
const factory = entityFactory.withTransaction(prisma);
```

### Gestion des erreurs
```typescript
try {
  const result = await entityService.create(entityType, data, userId);
  if (!result.success) {
    // Gérer l'erreur
  }
} catch (error) {
  // Log et retourner une erreur générique
}
```

### Types stricts
```typescript
// Utiliser les types Prisma pour les opérations
const createData: Prisma.ClientCreateInput = { /* ... */ };
const updateData: Prisma.ClientUpdateInput = { /* ... */ };
```

## Migration depuis ClientSheet

Le code existant continue de fonctionner. Pour migrer progressivement :

1. **Phase 1** : Utilisez `ClientSheetWrapper` à la place de `ClientSheet`
2. **Phase 2** : Testez que tout fonctionne
3. **Phase 3** : Migrez vers `EntitySheet` avec `clientConfig` quand prêt
4. **Phase 4** : Supprimez l'ancien code une fois la migration complète

## Prochaines étapes

### ✅ Complété
1. Structure de base Frontend créée
2. Configurations pour Client, Société, Fournisseur
3. Hook useEntityForm pour la logique commune
4. Wrapper pour compatibilité
5. Architecture Backend générique (Factory, Services, Repository)
6. Gestion des fichiers et documents
7. Système de références uniques

### ⏳ En cours
1. Rendre les sections Frontend génériques
2. Créer un système de rendu de champs dynamique
3. Tests unitaires et d'intégration

### 📋 À faire
1. Créer les modèles Prisma pour Société et Fournisseur
2. Implémenter les sections personnalisées (Certifications, Contacts, etc.)
3. Ajouter la gestion des permissions par type d'entité
4. Interface d'administration pour créer des types d'entités dynamiquement
5. Export/Import de configurations
6. Templates de configurations réutilisables

## Notes importantes

- Le système est conçu pour être extensible sans casser l'existant
- Les validations Zod sont centralisées dans les configurations
- L'architecture suit les principes SOLID et DRY
- Les transactions Prisma garantissent l'intégrité des données
- TypeScript strict mode pour éviter les erreurs runtime