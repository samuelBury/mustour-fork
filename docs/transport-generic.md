# Système de Transport Générique

## Vue d'ensemble

Ce système permet de réutiliser le composant `FlightForm` pour différents types de transport (flight, autocar, train) en adaptant dynamiquement les labels et en convertissant les noms de champs entre le formulaire et le backend.

## Architecture

```
┌─────────────────┐
│   FlightForm    │  (transportType="flight" ou "autocar")
│                 │
│  - Labels ✓     │  ← Adaptés via transportConfig.ts
│  - Champs ✓     │  ← Noms spécifiques (flightNumber / autocarNumber)
└────────┬────────┘
         │
         │ handleSubmit
         ▼
┌─────────────────┐
│   converter.ts  │
│                 │
│  flight: pass   │  → Aucune conversion
│  autocar: map   │  → autocarNumber → flightNumber
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│     Backend     │  (table Flight)
│                 │
│  flightNumber   │
│  airline        │
│  departureAirport│
└─────────────────┘
```

## Fichiers clés

### 1. `/types/transportConfig.ts`
**Rôle** : Configuration des labels et champs par type de transport

```typescript
// Définit les labels dynamiques
TRANSPORT_LABELS = {
  flight: { number: "Numéro de vol", location: "Aéroport" },
  autocar: { number: "Numéro de bus", location: "Gare routière" }
}

// Génère les champs avec les bons noms
getDepartureFields(transportType) → [
  { name: transportType === "flight" ? "departureAirport" : "departureStation" }
]
```

### 2. `/lib/transport/converter.ts`
**Rôle** : Conversion des données entre formulaire et backend

```typescript
convertToBackendFormat(data, transportType)
  - flight → pass-through (aucune conversion)
  - autocar → map vers champs flight (autocarNumber → flightNumber)

convertFromBackendFormat(data, transportType)
  - flight → pass-through
  - autocar → map depuis champs flight (flightNumber → autocarNumber)
```

### 3. `/components/Flight/CreateFlight/FlightForm.tsx`
**Rôle** : Formulaire générique qui utilise la conversion

```typescript
const FlightForm = ({ transportType = "flight" }) => {
  // ...

  const handleFormSubmit = async (data) => {
    // Conversion automatique selon le transportType
    const convertedData = convertToBackendFormat(data, transportType);
    await onSubmit(convertedData);
  };
}
```

## Utilisation

### Pour Flight (existant)
```tsx
<FlightForm
  transportType="flight"  // Labels: "Vol", "Aéroport"
  onSubmit={createFlight}  // Champs: flightNumber, departureAirport
/>
```
→ **Aucune conversion** : Les champs sont déjà corrects

### Pour Autocar (futur)
```tsx
<FlightForm
  transportType="autocar"  // Labels: "Autocar", "Gare routière"
  onSubmit={createFlight}   // Champs: autocarNumber, departureStation
/>
```
→ **Conversion automatique** :
- `autocarNumber` → `flightNumber`
- `departureStation` → `departureAirport`
- Backend reçoit le format Flight

## Mappings de conversion

### Autocar → Flight
| Champ Autocar | → | Champ Flight (Backend) |
|---------------|---|------------------------|
| `autocarNumber` | → | `flightNumber` |
| `company` | → | `airline` |
| `busType` | → | `aircraftType` |
| `departureStation` | → | `departureAirport` |
| `departureStationCode` | → | `departureAirportIATA` |
| `arrivalStation` | → | `arrivalAirport` |
| `arrivalStationCode` | → | `arrivalAirportIATA` |

## Avantages

✅ **Code réutilisable** : Un seul formulaire pour tous les transports
✅ **Backend stable** : Pas besoin de modifier la table Flight
✅ **Labels dynamiques** : Interface adaptée à chaque transport
✅ **Type-safe** : TypeScript garantit la cohérence
✅ **Migration progressive** : Peut coexister avec AutocarForm existant

## Migration progressive

1. **Étape actuelle** : FlightForm utilise la conversion (pass-through pour flight)
2. **Prochaine étape** : Remplacer AutocarForm par FlightForm avec `transportType="autocar"`
3. **Étapes futures** : Ajouter train, boat, etc.

## Exemple complet

```tsx
// Page création autocar
import FlightForm from "@/components/Flight/CreateFlight";

export default function AddAutocarPage() {
  return (
    <FlightForm
      transportType="autocar"
      onSubmit={async (data) => {
        // data contient: autocarNumber, departureStation, etc.
        // converter.ts transforme automatiquement vers:
        // flightNumber, departureAirport, etc.
        const result = await createFlight(data);
        return result;
      }}
    />
  );
}
```

## Notes techniques

- Les champs communs (`departureCountry`, `departureCity`, `totalSeats`) ne sont pas convertis
- Seuls les champs spécifiques au transport sont mappés
- La validation Zod utilise toujours le schéma Flight (champs backend)
- Les conversions sont bidirectionnelles pour l'édition
