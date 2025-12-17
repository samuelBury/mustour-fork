Always use the best practices of code DRY, KISS
For the UI use the components already created like BlockTitle, LabelBlock,
The form components that are inside components/Form
Do not ever use any type always use the right TS type.
Do not use useEffect, for fetch use swr, for other thing use events
at the end do a "npx tsc --noEmit" to verify the ts types if there is an error fix it
Write a very simple code that a junior dev can understand
do not use barel file

---

## Custom Hooks

### Règles Obligatoires

1. **Single Responsibility** : 1 hook = 1 responsabilité. Si le nom contient "And", c'est trop.
2. **Taille** : < 150 lignes. Au-delà, découper en plusieurs hooks.
3. **Naming** : `use[Domain][Action]` (ex: `useFlightSearch`, `usePricingData`)
4. **Pas de useEffect pour fetch** : Utiliser SWR uniquement.
5. **Return max 10 propriétés** : Sinon grouper logiquement.

---

### Structure Type

```typescript
interface UseXxxReturn {
  // Typer explicitement le retour
}

export const useXxx = (params): UseXxxReturn => {
  // SWR pour les données
  const { data, isLoading, error, mutate } = useSWR(key, fetcher);

  // Actions avec useCallback
  const handleAction = useCallback(() => {
    // ...
  }, [deps]);

  return { data, isLoading, error, handleAction };
};
```

utilise au maximum les composants deja existant, notament les composants qui se trouvent dans le dossier Form pour les formulaires, le composant Button dans components/Button
Pour button pas besoin de metre le type=button il est deja par default

---

### Patterns

**Data Fetching** → SWR, retourner `{ data, isLoading, error, mutate }`

**Form** → React Hook Form + zodResolver, retourner `{ form, handleSubmit, isSubmitting }`

**State Local** → useState + useCallback pour les actions

**Context** → useContext + throw error si hors provider

**Composition** → Combiner plusieurs petits hooks dans un hook parent

---

### Anti-Patterns

```typescript
// INTERDIT - useEffect pour fetch
useEffect(() => { fetch(...) }, []);

// CORRECT - SWR
const { data } = useSWR(key, fetcher);
```

```typescript
// INTERDIT - State dérivé
const [fullName, setFullName] = useState(first + last);
useEffect(() => setFullName(first + last), [first, last]);

// CORRECT - Calculé directement
const fullName = first + last;
```

```typescript
// INTERDIT - Hook trop gros (>150 lignes, >10 returns)
// CORRECT - Découper en useXxxData + useXxxForm + useXxxActions
```

---

### Checklist

- [ ] 1 seule responsabilité
- [ ] < 150 lignes
- [ ] SWR pour fetch (pas useEffect)
- [ ] Types explicites (pas any)
- [ ] useCallback pour les fonctions retournées
- [ ] Cleanup des events/subscriptions
