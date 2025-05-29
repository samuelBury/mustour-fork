# MutationManager - Gestionnaire de Mutations Prisma

Une classe TypeScript générique pour gérer toutes les opérations de mutation (CREATE, UPDATE, DELETE, UPSERT) avec Prisma de manière type-safe.

## Fonctionnalités

- ✅ **Types TypeScript forts** - Aucun `any`, types complets basés sur le schéma Prisma
- ✅ **Opérations CRUD complètes** - Create, Update, Delete, Upsert
- ✅ **Support des transactions** - Exécution de plusieurs mutations en une seule transaction
- ✅ **Gestion d'erreurs robuste** - Messages d'erreur clairs et détaillés
- ✅ **Options de requête** - Support des `include` et `select`
- ✅ **Tous les modèles supportés** - Fonctionne avec tous les modèles du schéma Prisma

## Installation et Import

```typescript
import {
  MutationManager,
  mutationManager,
} from "@/lib/database/mutation-manager";
```

## Utilisation de Base

### Création d'un enregistrement

```typescript
const newClient = await mutationManager.execute({
  tableName: "Client",
  operation: "create",
  data: {
    reference: "CLI-001",
    civility: "M.",
    firstName: "Jean",
    lastName: "Dupont",
    address: "123 rue de la Paix",
    postalCode: "75001",
    city: "Paris",
    country: "France",
    rating: 5,
  },
  options: {
    include: {
      company: true,
      documents: true,
    },
  },
});
```

### Mise à jour d'un enregistrement

```typescript
const updatedClient = await mutationManager.execute({
  tableName: "Client",
  operation: "update",
  where: { id: "client-id" },
  data: {
    email: "jean.dupont@email.com",
    phone: "+33123456789",
  },
});
```

### Suppression d'un enregistrement

```typescript
const deletedDocument = await mutationManager.execute({
  tableName: "Document",
  operation: "delete",
  where: { id: "doc-123" },
});
```

### Upsert (Create ou Update)

```typescript
const upsertedProduct = await mutationManager.execute({
  tableName: "Product",
  operation: "upsert",
  where: {
    name_subscriptionId: {
      name: "Premium Feature",
      subscriptionId: "sub-123",
    },
  },
  create: {
    name: "Premium Feature",
    quota: 100,
    subscription: {
      connect: { id: "sub-123" },
    },
  },
  update: {
    quota: 150,
  },
});
```

## Transactions

Exécuter plusieurs mutations dans une seule transaction :

```typescript
const results = await mutationManager.executeTransaction([
  {
    tableName: "Company",
    operation: "create",
    data: {
      name: "New Company",
    },
  },
  {
    tableName: "Client",
    operation: "create",
    data: {
      reference: "CLI-002",
      civility: "Mme",
      firstName: "Marie",
      lastName: "Martin",
      address: "456 avenue des Champs",
      postalCode: "75008",
      city: "Paris",
      country: "France",
    },
  },
  {
    tableName: "CommercialAction",
    operation: "create",
    data: {
      title: "Premier contact",
      client: {
        connect: { reference: "CLI-002" },
      },
      user: {
        connect: { id: "user-123" },
      },
    },
  },
]);
```

## Options de Requête

### Include (Relations)

```typescript
const clientWithRelations = await mutationManager.execute({
  tableName: "Client",
  operation: "create",
  data: {
    /* ... */
  },
  options: {
    include: {
      company: true,
      documents: true,
      commercialActions: {
        include: {
          user: true,
        },
      },
    },
  },
});
```

### Select (Champs spécifiques)

```typescript
const clientPartial = await mutationManager.execute({
  tableName: "Client",
  operation: "update",
  where: { id: "client-id" },
  data: { email: "new@email.com" },
  options: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
});
```

## Modèles Supportés

La classe supporte tous les modèles du schéma Prisma :

- `User`, `Client`, `Flight`, `Product`, `Subscription`
- `Document`, `Company`, `CommercialAction`, `Feature`
- `ProductUsage`, `SecondaryAddress`, `CommercialFollowUp`
- `PayerLink`, `KeyValue`, `AppFeature`, `UserFeature`
- `Organization`, `Settings`, `SettingValue_*`
- `OauthAccount`, `MagicLink`, `Session`
- `AgeType`, `HostingAgeType`
- Et tous les autres modèles définis dans le schéma

## Gestion d'Erreurs

```typescript
try {
  const result = await mutationManager.execute({
    tableName: "Client",
    operation: "create",
    data: {
      /* ... */
    },
  });
} catch (error) {
  console.error("Mutation failed:", error.message);
  // Gestion spécifique de l'erreur
}
```

## Instance Personnalisée

Vous pouvez créer votre propre instance avec un client Prisma spécifique :

```typescript
import { PrismaClient } from "@prisma/client";
import { MutationManager } from "@/lib/database/mutation-manager";

const customPrisma = new PrismaClient();
const customMutationManager = new MutationManager(customPrisma);
```

## Avantages

1. **Type Safety** : Tous les types sont vérifiés à la compilation
2. **Réutilisabilité** : Une seule classe pour toutes les mutations
3. **Consistance** : Interface uniforme pour toutes les opérations
4. **Maintenabilité** : Centralisation de la logique de mutation
5. **Transactions** : Support natif des transactions Prisma
6. **Flexibilité** : Support complet des options Prisma (include, select)

## Bonnes Pratiques

1. **Validation** : Validez toujours les données avant de les passer à la classe
2. **Gestion d'erreurs** : Utilisez des try-catch pour gérer les erreurs
3. **Transactions** : Utilisez les transactions pour les opérations liées
4. **Performance** : Utilisez `select` pour limiter les données retournées
5. **Relations** : Utilisez `include` avec parcimonie pour éviter les sur-requêtes
