# Guide de Debugging pour Développeurs Juniors

## 1. Vue d'ensemble

Ce guide vous aidera à comprendre comment debugger efficacement les problèmes dans l'application Mustour. Il couvre les patterns d'erreurs, les outils de debugging, et les techniques pour tracer les données à travers les différentes couches de l'application.

### Architecture en couches

```
┌─────────────────────────────────────────────────────────────────┐
│                         COMPOSANT                                │
│  (React Hook Form + Zod validation)                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │ onSubmit()
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                       SERVER ACTION                              │
│  (/actions/*.ts - try/catch + logger)                           │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                          SERVICE                                 │
│  (/services/*/*.service.ts - logique métier)                    │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                        REPOSITORY                                │
│  (/repository/*/queries.ts, mutations.ts)                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                          PRISMA                                  │
│  (db.model.create/update/delete)                                │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                        POSTGRESQL                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Système de Gestion des Erreurs

### 2.1 Logger Utility

**Fichier :** `/utils/logger.ts`

Le logger centralise tous les logs de l'application et se désactive automatiquement en environnement de test.

```typescript
// Comment l'utiliser
import { logger } from "@/utils/logger";

// Log d'information
logger({
  message: "Création du vol réussie",
  context: { flightId: flight.id }
}).info();

// Log d'erreur (le plus courant)
logger({
  message: "Erreur lors de la création du vol",
  context: error  // L'objet erreur complet
}).error();

// Log d'avertissement
logger({
  message: "Données partielles reçues",
  context: { missingFields: ["phone", "email"] }
}).warn();
```

**Points importants :**
- Les logs sont **silencieux en mode test** (`NODE_ENV === 'test'`)
- Toujours inclure le `context` avec les données pertinentes
- Utiliser `.error()` dans les blocs `catch`

---

### 2.2 Prisma Error Handler

**Fichier :** `/lib/handlers/prismaErrorHandler.ts`

Ce handler transforme les erreurs Prisma en messages utilisateur.

#### Table des codes d'erreur Prisma

| Code | Status HTTP | Message | Cause probable |
|------|-------------|---------|----------------|
| **P2000** | 400 | Valeur trop longue | Texte dépasse la limite du champ |
| **P2001** | 404 | Enregistrement non trouvé | ID invalide ou supprimé |
| **P2002** | 409 | Donnée identique existe déjà | Violation de contrainte UNIQUE |
| **P2003** | 400 | Erreur de clé étrangère | Référence vers un enregistrement inexistant |
| **P2011** | 400 | Violation non nul | Champ requis manquant |
| **P2012** | 400 | Valeur requise manquante | Champ obligatoire non fourni |
| **P2014** | 400 | Relation requise violée | Relation obligatoire non respectée |
| **P2015** | 404 | Enregistrement lié non trouvé | Foreign key vers enregistrement supprimé |
| **P2024** | 500 | Délai de connexion dépassé | Problème de connexion DB |
| **P2025** | 404 | Enregistrement requis non trouvé | Record to update/delete not found |
| **P2034** | 500 | Conflit de transaction | Transaction concurrente, réessayer |
| **P2037** | 500 | Trop de connexions | Pool de connexions épuisé |

#### Comment debugger une erreur Prisma

```typescript
// Dans la console, vous verrez :
// prisma error handler {"error":"Une donnée identique existe déjà.","status":409,"code":"P2002"}

// Pour comprendre quelle donnée :
// 1. Regardez le code (P2002 = unique constraint)
// 2. Vérifiez les champs uniques dans schema.prisma
// 3. Cherchez la valeur en double avec Prisma Studio
```

---

### 2.3 withErrorHandling Wrapper

**Fichier :** `/lib/handlers/withErrorHandling.ts`

Ce wrapper encapsule les routes API pour capturer automatiquement les erreurs.

```typescript
// Utilisation dans une route API
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

export const POST = withErrorHandling(async (request, { params }) => {
  // Votre code ici
  // Si une erreur se produit, elle sera automatiquement :
  // 1. Loggée dans la console
  // 2. Transformée en réponse JSON appropriée
  return NextResponse.json(data);
});
```

**Flux de traitement :**
```
Erreur → handlePrismaError() → Si Prisma → Message mappé
                             → Sinon → "Erreur interne du serveur"
```

---

### 2.4 ActionResponse Pattern

**Fichier :** `/lib/actions/types.ts`

Toutes les Server Actions retournent ce format standardisé :

```typescript
// Type de réponse
type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// Utilisation dans une action
export async function createFlight(data: FlightFormData) {
  try {
    const flight = await flightService.createFlight(data);
    return { success: true, data: flight };  // ✅ Succès
  } catch (error) {
    logger({ message: "Erreur", context: error }).error();
    return { success: false, error: "Message utilisateur" };  // ❌ Échec
  }
}

// Utilisation côté client
const result = await createFlight(formData);

if (result.success) {
  console.log("Créé avec ID:", result.data.id);
} else {
  console.error("Erreur:", result.error);
  toast({ title: "Erreur", description: result.error, status: "error" });
}
```

**Type guards disponibles :**
```typescript
import { isSuccess, isError } from "@/lib/actions/types";

if (isSuccess(result)) {
  // TypeScript sait que result.data existe
}

if (isError(result)) {
  // TypeScript sait que result.error existe
}
```

---

### 2.5 Toast Notifications

**Fichier :** `/components/ui/use-toast.ts`

Pour afficher des messages à l'utilisateur :

```typescript
import { toast } from "@/components/ui/use-toast";

// Succès
toast({
  title: "Opération réussie!",
  description: "Le vol a été créé avec succès",
  status: "success"
});

// Erreur
toast({
  title: "Erreur",
  description: "Une erreur est survenue lors de la création",
  status: "error"
});

// Avertissement
toast({
  title: "Attention",
  description: "Certains champs sont incomplets",
  status: "warning"
});
```

**Configuration :**
- Maximum 1 toast visible à la fois (`TOAST_LIMIT = 1`)
- Disparition automatique après 5 secondes (`TOAST_REMOVE_DELAY = 5000`)

---

## 3. Debugging des Formulaires

### 3.1 React Hook Form - Inspecter l'état

```typescript
const { formState, watch, getValues, setValue } = useForm();

// Voir toutes les erreurs de validation
console.log('[Form] Errors:', formState.errors);

// Surveiller un champ spécifique en temps réel
const departureCity = watch('departureCity');
console.log('[Form] departureCity changed:', departureCity);

// Obtenir toutes les valeurs actuelles
console.log('[Form] All values:', getValues());

// Vérifier si le formulaire est valide
console.log('[Form] isValid:', formState.isValid);
console.log('[Form] isSubmitting:', formState.isSubmitting);
```

### 3.2 Afficher les erreurs de validation

```typescript
// Structure d'une erreur Zod dans formState.errors
{
  departureCity: {
    type: "too_small",
    message: "La ville de départ est requise",
    ref: { name: "departureCity" }
  },
  seatPurchases: {
    0: {
      quantity: {
        message: "La quantité doit être positive"
      }
    }
  }
}

// Parcourir les erreurs pour debug
Object.entries(formState.errors).forEach(([field, error]) => {
  console.log(`[Validation] ${field}:`, error.message);
});
```

### 3.3 Debug Zod avec safeParse

```typescript
import { flightSchema } from "@/types/flight";

// Tester la validation manuellement
const testData = {
  departureCity: "",  // Manquant
  arrivalCity: "Paris",
  // ...
};

const result = flightSchema.safeParse(testData);

if (!result.success) {
  console.log('[Zod] Validation failed:');
  result.error.issues.forEach(issue => {
    console.log(`  Path: ${issue.path.join('.')}`);
    console.log(`  Message: ${issue.message}`);
    console.log(`  Code: ${issue.code}`);
  });
} else {
  console.log('[Zod] Data is valid:', result.data);
}
```

### 3.4 Debug useFieldArray

```typescript
const { fields, append, remove } = useFieldArray({
  control,
  name: "seatPurchases"
});

// Voir l'état actuel
console.log('[FieldArray] fields:', fields);

// Debug lors de l'ajout
const handleAdd = () => {
  console.log('[FieldArray] Adding new item');
  append({ quantity: 0, price: 0 });
  console.log('[FieldArray] After append, fields:', fields.length + 1);
};

// Debug lors de la suppression
const handleRemove = (index: number) => {
  console.log('[FieldArray] Removing index:', index);
  console.log('[FieldArray] Item being removed:', fields[index]);
  remove(index);
};
```

**Erreurs courantes :**
- Oublier la prop `key={field.id}` (pas l'index!)
- Utiliser `register(`items.${index}.name`)` avec le mauvais path

---

## 4. Debugging des Requêtes

### 4.1 SWR - Cache et Revalidation

```typescript
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then(res => res.json());

const { data, error, isLoading, isValidating, mutate } = useSWR(
  `/api/flights/${flightId}`,
  fetcher
);

// Debug SWR state
console.log('[SWR] State:', {
  hasData: !!data,
  isLoading,
  isValidating,
  error: error?.message
});

// Forcer le rechargement
const handleRefresh = async () => {
  console.log('[SWR] Forcing revalidation');
  await mutate();  // Recharge depuis l'API
  console.log('[SWR] Revalidation complete');
};

// Mise à jour optimiste (sans attendre l'API)
const handleOptimisticUpdate = async (newData) => {
  mutate(newData, false);  // Update immédiat, pas de revalidation
  // Puis faire l'appel API
};
```

**Clés de cache conditionnelles :**
```typescript
// SWR ne fetch que si la clé est truthy
const { data } = useSWR(
  roomTypeId && subPeriodId
    ? `/api/pricing?roomTypeId=${roomTypeId}&subPeriodId=${subPeriodId}`
    : null,  // null = pas de requête
  fetcher
);
```

### 4.2 API Routes - Network Tab

**Dans Chrome DevTools > Network :**

1. Filtrer par `Fetch/XHR`
2. Cliquer sur la requête
3. Onglets importants :
   - **Headers** : URL, méthode, status
   - **Payload** : Corps de la requête (pour POST/PUT)
   - **Response** : Réponse JSON du serveur
   - **Timing** : Temps de réponse

**Status codes à connaître :**

| Code | Signification | Action |
|------|---------------|--------|
| 200 | Succès | OK |
| 201 | Créé | OK (POST) |
| 400 | Mauvaise requête | Vérifier les données envoyées |
| 401 | Non autorisé | Vérifier l'authentification |
| 403 | Interdit | Vérifier les permissions |
| 404 | Non trouvé | Vérifier l'URL ou l'ID |
| 409 | Conflit | Donnée en double |
| 500 | Erreur serveur | Vérifier les logs serveur |

### 4.3 Tracer une requête de bout en bout

```typescript
// 1. COMPOSANT - Avant l'appel
console.log('[Component] Submitting:', formData);

// 2. SERVER ACTION - Réception
export async function createFlight(data) {
  console.log('[Action] Received:', data);

  try {
    // 3. SERVICE - Logique métier
    console.log('[Service] Processing flight creation');
    const flight = await flightService.createFlight(data);

    // 4. REPOSITORY (dans le service)
    // console.log('[Repository] Prisma query result:', result);

    console.log('[Action] Success:', flight.id);
    return { success: true, data: flight };
  } catch (error) {
    console.log('[Action] Error:', error);
    return { success: false, error: "Erreur" };
  }
}

// 5. COMPOSANT - Réception de la réponse
const result = await createFlight(formData);
console.log('[Component] Response:', result);
```

---

## 5. Debugging des Contexts

### 5.1 Erreur "Hook hors du Provider"

```
Error: useOrganigramme doit être utilisé à l'intérieur d'un OrganigrammeProvider
```

**Cause :** Le composant utilisant le hook n'est pas enveloppé par le Provider.

**Solution :**
```tsx
// ❌ INCORRECT
function MyPage() {
  const { selectedItems } = useOrganigramme(); // Erreur!
  return <div>...</div>;
}

// ✅ CORRECT
function MyPage() {
  return (
    <OrganigrammeProvider initialTripData={tripData}>
      <MyComponent />  {/* Le hook fonctionne ici */}
    </OrganigrammeProvider>
  );
}

function MyComponent() {
  const { selectedItems } = useOrganigramme(); // OK!
  return <div>...</div>;
}
```

### 5.2 Debug de l'état du Context

```typescript
// Dans un composant enfant du Provider
const { selectedItems, globalOrder, direction } = useOrganigramme();

// Afficher l'état complet
console.log('[Context] selectedItems:', {
  transport: selectedItems.transport.length,
  transfert: selectedItems.transfert.length,
  hebergement: selectedItems.hebergement.length
});

console.log('[Context] globalOrder:', globalOrder);
console.log('[Context] direction:', direction);
```

---

## 6. Debugging Prisma

### 6.1 Prisma Studio

```bash
# Ouvrir l'interface graphique de la base de données
npx prisma studio
```

**Utilisation :**
- Visualiser les données directement
- Vérifier les relations entre tables
- Modifier des données pour tester
- Trouver les doublons (erreur P2002)

### 6.2 Activer les logs de requêtes

```typescript
// Dans /lib/database/db.ts (temporaire pour debug)
import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient({
  log: [
    { level: "query", emit: "stdout" },  // Affiche les requêtes SQL
    { level: "error", emit: "stdout" },
    { level: "warn", emit: "stdout" },
  ],
});
```

**Sortie exemple :**
```
prisma:query SELECT "Flight"."id", "Flight"."departureCity" FROM "Flight" WHERE "Flight"."organizationId" = $1
prisma:query - 12ms
```

### 6.3 Vérifier les migrations

```bash
# État des migrations
npx prisma migrate status

# Générer et appliquer une migration
npx prisma migrate dev --name description_du_changement

# Réinitialiser la base (ATTENTION: perte de données!)
npx prisma migrate reset
```

---

## 7. Outils et Techniques

### 7.1 React DevTools

**Installation :** Extension Chrome/Firefox "React Developer Tools"

**Fonctionnalités :**
- Inspecter les props et state des composants
- Voir la hiérarchie des composants
- Identifier les re-renders inutiles (Profiler)

### 7.2 Console Techniques

```typescript
// Grouper les logs
console.group('Flight Creation');
console.log('Step 1: Validation', validationResult);
console.log('Step 2: API Call', apiResponse);
console.log('Step 3: State Update', newState);
console.groupEnd();

// Mesurer le temps
console.time('createFlight');
await createFlight(data);
console.timeEnd('createFlight'); // Affiche: createFlight: 234.5ms

// Log conditionnel (dev only)
if (process.env.NODE_ENV === 'development') {
  console.log('[DEV]', debugInfo);
}

// Table pour les tableaux
console.table(seatPurchases);
```

### 7.3 Breakpoints VSCode

**Configuration `.vscode/launch.json` :**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: debug server-side",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

**Lancer en mode debug :**
```bash
NODE_OPTIONS='--inspect' yarn dev
```

---

## 8. Patterns de Debug par Couche

### Template de debug complet

```typescript
// ========== COMPOSANT ==========
console.log('[Component] Mount with props:', props);

const handleSubmit = async (data) => {
  console.log('[Component] Submit started:', data);
  const result = await serverAction(data);
  console.log('[Component] Submit result:', result);
};

// ========== SERVER ACTION ==========
"use server";
export async function serverAction(data) {
  console.log('[Action] Received:', JSON.stringify(data, null, 2));

  try {
    const result = await service.method(data);
    console.log('[Action] Success:', result.id);
    revalidatePath('/path');
    return { success: true, data: result };
  } catch (error) {
    console.log('[Action] Error:', error);
    logger({ message: "Error", context: error }).error();
    return { success: false, error: "Message" };
  }
}

// ========== SERVICE ==========
class MyService {
  async method(data) {
    console.log('[Service] Processing:', data);

    const result = await this.repository.create(data);
    console.log('[Service] Created:', result);

    return result;
  }
}

// ========== REPOSITORY ==========
async function create(data) {
  console.log('[Repository] Prisma create:', data);

  const result = await db.model.create({ data });
  console.log('[Repository] Result:', result);

  return result;
}
```

---

## 9. Checklist de Debugging

### Avant de demander de l'aide, vérifiez :

- [ ] Les erreurs dans la console du navigateur (F12)
- [ ] Les erreurs dans le terminal du serveur
- [ ] Le Network tab pour les requêtes API
- [ ] Les données avec Prisma Studio
- [ ] Le schéma Zod avec `safeParse()`
- [ ] L'état du formulaire avec `formState.errors`
- [ ] La hiérarchie des Providers (pour les erreurs de Context)

### Questions à se poser :

1. **L'erreur est côté client ou serveur ?**
   - Console navigateur → Client
   - Terminal → Serveur

2. **C'est une erreur de validation ou de base de données ?**
   - Zod error → Validation frontend
   - Prisma error (P2xxx) → Base de données

3. **Les données arrivent-elles au serveur ?**
   - Vérifier Network tab → Payload
   - Ajouter `console.log` dans la Server Action

4. **Les données sont-elles correctement formatées ?**
   - Comparer avec le type attendu
   - Vérifier les dates (string vs Date)
   - Vérifier les nombres (string vs number)

---

## 10. Ressources

| Ressource | URL |
|-----------|-----|
| Prisma Error Reference | https://www.prisma.io/docs/reference/api-reference/error-reference |
| React Hook Form | https://react-hook-form.com/docs |
| Zod Documentation | https://zod.dev/ |
| SWR Documentation | https://swr.vercel.app/docs |
| Next.js Error Handling | https://nextjs.org/docs/app/building-your-application/routing/error-handling |
