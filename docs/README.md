# Documentation Développeur - Mustour

Bienvenue dans la documentation technique du projet Mustour, une plateforme SaaS de gestion de voyages multi-tenant.

## Présentation du projet

Mustour est une application Next.js 15 permettant aux agences de voyage de gérer :
- Les **vols** (achats de sièges, allocations aux agences)
- Les **autocars** (transferts et transports)
- Les **hébergements** (hôtels avec tarification complexe)
- Les **clients** (CRM avec actions commerciales)
- Les **sociétés et fournisseurs**
- Les **voyages** (assemblage de tous les composants)

---

## Architecture du projet

### Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Composants React (components/)               │  │
│  │         React Hook Form + Validation Zod                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        CONTROLLERS                               │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────────┐  │
│  │   API Routes   │ │ Server Actions │ │    tRPC Routes     │  │
│  │  /app/api/     │ │   /actions/    │ │     /server/       │  │
│  └────────────────┘ └────────────────┘ └────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         SERVICES                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   /services/                              │  │
│  │        Logique métier, orchestration, validations         │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        REPOSITORY                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   /repository/                            │  │
│  │       queries.ts (lecture) + mutations.ts (écriture)      │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        BASE DE DONNÉES                           │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              PostgreSQL via Prisma ORM                    │  │
│  │                    /prisma/                               │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Technologies principales

| Technologie | Version | Rôle |
|-------------|---------|------|
| Next.js | 15.3.5 | Framework React full-stack |
| React | 19.1.0 | Bibliothèque UI |
| TypeScript | 5.x | Typage statique |
| Prisma | 5.17.0 | ORM base de données |
| React Hook Form | 7.50.1 | Gestion des formulaires |
| Zod | 3.24.2 | Validation des données |
| Tailwind CSS | 3.3.0 | Styles CSS |
| SWR | 2.3.2 | Fetching de données côté client |

---

## Structure des dossiers

```
/app
├── [locale]/                    # Routes internationalisées (fr/en)
│   ├── (protected)/             # Routes authentifiées
│   │   └── dashboard/           # Tableaux de bord
│   │       ├── flight/          # Module Vol
│   │       ├── autocar/         # Module Autocar
│   │       ├── hebergement/     # Module Hébergement
│   │       ├── clients/         # Module Client
│   │       ├── suppliers/       # Sociétés et Fournisseurs
│   │       └── trip/            # Module Trip (Voyage)
│   └── (withLayout)/            # Routes publiques
└── api/                         # Routes API REST

/components                      # Composants React
├── Flight/                      # Composants vol
├── Autocar/                     # Composants autocar
├── Hosting/                     # Composants hébergement
├── ClientSheet/                 # Composants client
├── EntitySheet/                 # Composants génériques entités
├── Trip/                        # Composants voyage
└── ui/                          # Composants UI réutilisables

/types                           # Types TypeScript et schémas Zod
├── flight.ts                    # Types et validation vol
├── autocar.ts                   # Types et validation autocar
├── hosting.ts                   # Types et validation hébergement
├── client.ts                    # Types et validation client
├── company.ts                   # Types et validation société
├── supplier.ts                  # Types et validation fournisseur
└── trip.ts                      # Types et validation voyage

/services                        # Couche logique métier
├── flight/
├── autocar/
├── hosting/
├── trip/
└── reservation/                 # Moteur de recherche hôtels

/repository                      # Couche accès aux données
├── flight/
├── autocar/
├── hosting/
├── client/
├── pricing/
└── trip/

/actions                         # Server Actions Next.js
├── flight.actions.ts
├── autocar.actions.ts
├── hosting.actions.ts
└── tripActions.ts

/hooks                           # Hooks React personnalisés
├── clients/
└── organigram/                  # Hooks pour module Trip
```

---

## Pattern de formulaire standard

Tous les modules suivent le même pattern pour les formulaires :

### 1. Définition du schéma Zod (validation)

```typescript
// /types/monModule.ts
import { z } from "zod";

export const monModuleSchema = z.object({
  nom: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide").optional(),
  quantite: z.coerce.number().min(0, "Doit être positif"),
});

export type MonModuleFormData = z.infer<typeof monModuleSchema>;
```

### 2. Composant formulaire React

```typescript
// /components/MonModule/MonModuleForm.tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { monModuleSchema, MonModuleFormData } from "@/types/monModule";

export function MonModuleForm() {
  // Initialisation du formulaire avec validation Zod
  const form = useForm<MonModuleFormData>({
    resolver: zodResolver(monModuleSchema),
    defaultValues: {
      nom: "",
      email: "",
      quantite: 0,
    },
  });

  // Soumission du formulaire
  const onSubmit = async (data: MonModuleFormData) => {
    // data est déjà validé par Zod
    const result = await monAction(data);
    if (result.success) {
      toast({ title: "Succès!" });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Champs du formulaire */}
    </form>
  );
}
```

### 3. Server Action

```typescript
// /actions/monModule.actions.ts
"use server";

import { monModuleSchema } from "@/types/monModule";
import { monModuleService } from "@/services/monModule/monModule.service";

export async function createMonModule(data: unknown) {
  // Validation côté serveur (double validation)
  const validated = monModuleSchema.safeParse(data);
  if (!validated.success) {
    return { success: false, error: validated.error.message };
  }

  // Appel au service
  const result = await monModuleService.create(validated.data);
  return { success: true, data: result };
}
```

### 4. Service

```typescript
// /services/monModule/monModule.service.ts
import { monModuleRepository } from "@/repository/monModule";

export const monModuleService = {
  async create(data: MonModuleFormData) {
    // Logique métier ici
    return await monModuleRepository.create(data);
  },
};
```

### 5. Repository

```typescript
// /repository/monModule/mutations.ts
import { db } from "@/lib/database/db";

export const monModuleRepository = {
  async create(data: MonModuleFormData) {
    return await db.monModule.create({ data });
  },
};
```

---

## Flux de données complet

```
┌───────────────────┐
│    Utilisateur    │
│  remplit le form  │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  React Hook Form  │
│  + Validation Zod │ ◄── Validation FRONTEND
│   (temps réel)    │
└─────────┬─────────┘
          │ form.handleSubmit()
          ▼
┌───────────────────┐
│  Server Action    │
│  /actions/*.ts    │ ◄── Validation BACKEND
│  (re-validation)  │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│     Service       │
│  /services/*.ts   │ ◄── Logique métier
│ (règles business) │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│    Repository     │
│  /repository/*.ts │ ◄── Accès données
│   (Prisma ORM)    │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│   PostgreSQL      │
│  Base de données  │
└───────────────────┘
```

---

## Conventions importantes

### Nommage des fichiers

| Type | Convention | Exemple |
|------|------------|---------|
| Composant | PascalCase | `FlightForm.tsx` |
| Hook | camelCase avec `use` | `useFlightData.ts` |
| Service | camelCase.service.ts | `flight.service.ts` |
| Action | camelCase.actions.ts | `flight.actions.ts` |
| Type | PascalCase + Data | `FlightFormData` |
| Schéma Zod | camelCase + Schema | `flightSchema` |

### Import de la base de données

Toujours utiliser :
```typescript
import { db } from "@/lib/database/db";
```

### Gestion des erreurs

```typescript
import { logger } from "@/utils/logger";

try {
  // Code
} catch (error) {
  logger.error("Description de l'erreur", { context: "monModule", error });
  return { success: false, error: "Message utilisateur" };
}
```

---

## Documentation des modules

Chaque module est documenté en détail dans son propre fichier :

1. **[Hébergement](./01-hebergement.md)** - Gestion des hôtels et tarification
2. **[Vol](./02-vol.md)** - Gestion des vols et allocation de sièges
3. **[Autocar](./03-autocar.md)** - Gestion des autocars et transferts
4. **[Client](./04-client.md)** - Gestion des clients (CRM)
5. **[Société](./05-societe.md)** - Gestion des sociétés
6. **[Fournisseur](./06-fournisseur.md)** - Gestion des fournisseurs
7. **[Trip](./07-trip.md)** - Assemblage de voyages
8. **[Guide de Debugging](./08-debugging-guide.md)** - Debug et résolution de problèmes

---

## Commandes de développement

```bash
# Démarrer le serveur de développement
yarn dev

# Build de production
yarn build

# Tests
yarn test

# Lint
yarn lint

# Générer le schéma Prisma
yarn generate
```

---

## Points d'attention pour les juniors

1. **Toujours valider deux fois** : Frontend (Zod + React Hook Form) ET Backend (Server Action)

2. **Ne jamais utiliser `any`** : Définir des types explicites dans `/types/`

3. **Respecter l'architecture en couches** : Ne pas appeler Prisma directement depuis les composants

4. **Utiliser les hooks existants** : Vérifier `/hooks/` avant de créer un nouveau hook

5. **Erreurs Prisma** : Toujours wrapper avec `withErrorHandling` de `/lib/handlers/`

6. **Multi-tenant** : Toujours filtrer par `organizationId` dans les requêtes

7. **Code mort** : Ignorer les fichiers avec "copy" dans le nom ou marqués comme obsolètes
