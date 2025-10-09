# Guide du système EntitySheet

## Vue d'ensemble

Le système EntitySheet est une architecture flexible permettant de créer des formulaires pour différents types d'entités (Client, Société, Fournisseur) sans duplication de code.

## Structure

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

## Utilisation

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

### Étape 1 : Créer le fichier de configuration

Créez un nouveau fichier dans `/components/EntitySheet/configs/` :

```typescript
// myEntityConfig.ts
import { z } from "zod";
import { EntitySheetConfig } from "./types";

// Définir le schema de validation
export const myEntitySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Le nom est requis"),
  // ... autres champs
});

// Définir la configuration
export const myEntityConfig: EntitySheetConfig = {
  entityType: "myEntity",
  entityLabel: "Mon Entité",
  schema: myEntitySchema,
  apiEndpoint: "/api/my-entity",
  features: {
    hasDocuments: true,
    hasRating: false,
    // ... autres features
  },
  sections: [
    {
      id: "info",
      title: "Informations",
      fields: [
        {
          name: "name",
          label: "Nom",
          type: "text",
          required: true,
        },
        // ... autres champs
      ],
    },
    // ... autres sections
  ],
  messages: {
    success: "Entité enregistrée avec succès",
    error: "Erreur lors de l'enregistrement",
  },
};
```

### Étape 2 : Exporter la configuration

Ajoutez l'export dans `/components/EntitySheet/configs/index.ts` :

```typescript
export { myEntityConfig } from "./myEntityConfig";

// Et mettez à jour getConfigByType :
export const getConfigByType = async (entityType: string) => {
  switch (entityType) {
    // ... cas existants
    case "myEntity":
      const { myEntityConfig } = await import("./myEntityConfig");
      return myEntityConfig;
    // ...
  }
};
```

## Configuration des sections

### Types de sections supportées

1. **Sections avec champs** : Définissez les champs dans la configuration
2. **Sections personnalisées** : Utilisez un composant React personnalisé
3. **Sections dynamiques** : Listes d'éléments (adresses secondaires, contacts, etc.)

### Exemple de section avec champs

```typescript
{
  id: "contact",
  title: "Coordonnées",
  color: "#166678",
  fields: [
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
      placeholder: "email@example.com",
    },
    {
      name: "phone",
      label: "Téléphone",
      type: "phone",
      dependsOn: "country", // Champ conditionnel
      showWhen: (country) => country === "FR",
    },
  ],
}
```

### Exemple de section personnalisée

```typescript
{
  id: "custom",
  title: "Section personnalisée",
  component: MyCustomComponent, // Votre composant React
}
```

## Features disponibles

Les features contrôlent quelles fonctionnalités sont disponibles :

```typescript
features: {
  hasLinkedEntities: true,     // Entités liées (clients adjoints)
  hasSecondaryAddresses: true,  // Adresses secondaires
  hasCommercial: true,          // Suivi commercial
  hasDocuments: true,           // Gestion des documents
  hasRating: true,              // Système de notation
  hasPhoto: true,               // Photo/Logo
}
```

## Transformation des données

Vous pouvez transformer les données avant l'envoi :

```typescript
transformData: (data) => {
  return {
    ...data,
    // Transformation personnalisée
    fullName: `${data.firstName} ${data.lastName}`,
  };
}
```

## Prochaines étapes

### À court terme
1. ✅ Structure de base créée
2. ✅ Configurations pour Client, Société, Fournisseur
3. ✅ Hook useEntityForm pour la logique commune
4. ✅ Wrapper pour compatibilité
5. ⏳ Rendre les sections génériques (PersonalInformation, etc.)
6. ⏳ Créer un système de rendu de champs dynamique

### À moyen terme
1. Créer les API endpoints pour Société et Fournisseur
2. Ajouter les modèles Prisma correspondants
3. Implémenter les sections personnalisées (Certifications, Contacts, etc.)
4. Ajouter la gestion des permissions par type d'entité

### À long terme
1. Interface d'administration pour créer des types d'entités dynamiquement
2. Export/Import de configurations
3. Templates de configurations réutilisables

## Migration depuis ClientSheet

Le code existant continue de fonctionner. Pour migrer progressivement :

1. Utilisez `ClientSheetWrapper` à la place de `ClientSheet`
2. Testez que tout fonctionne
3. Migrez vers `EntitySheet` avec `clientConfig` quand prêt
4. Supprimez l'ancien code une fois la migration complète

## Notes importantes

- Les sections existantes (PersonalInformation, ContactInformation, etc.) sont encore utilisées temporairement
- Le système est conçu pour être extensible sans casser l'existant
- Les validations Zod sont centralisées dans les configurations
- L'API doit supporter les nouveaux endpoints pour les nouveaux types d'entités