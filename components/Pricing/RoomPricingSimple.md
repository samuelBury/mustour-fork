# RoomPricingSimple

Composant de pricing des chambres simplifié qui charge automatiquement les chambres depuis l'API et permet la configuration complète des prix.

## Utilisation

```tsx
import RoomPricingSimple from "@/components/Pricing/RoomPricingSimple";

<RoomPricingSimple
  hostingId="hosting-id"
  periodId="period-id"
  subPeriodId="sub-period-id"
/>;
```

## Fonctionnalités

- **Chargement automatique** des chambres via `/api/hostings/roomType`
- **Chargement automatique** des types d'âge via `/api/hostings/ageTypes`
- **Affichage automatique** de 2 adultes par défaut dans chaque chambre
- **Modification individuelle** des prix pour chaque adulte
- **Ajout multiple** du même type d'âge (enfant 1, 2, 3... adulte 3, 4, 5...)
- **Interface LabelBlock** pour tous les champs de saisie
- **Icône SVG plus** pour l'ajout de types d'âge
- **Positionnement intelligent** des types d'âge selon leur type de base
- **Sauvegarde groupée** de tous les pricings

## Nouvelles fonctionnalités

### Modification individuelle des adultes

- Les prix des adultes ne sont plus calculés automatiquement
- Chaque adulte a son propre champ de prix modifiable
- Ajout/suppression d'adultes conserve les prix existants

### Ajout multiple des types d'âge

- Possibilité d'ajouter plusieurs fois le même type (enfant 1, enfant 2, etc.)
- Numérotation automatique selon le nombre d'instances du même type
- Positionnement intelligent selon le `baseType`

### Interface améliorée

- Utilisation de `LabelBlock` pour tous les inputs
- Icon SVG `/svgs/icons/plus.svg` pour les boutons d'ajout
- Layout responsive adapté aux nouvelles fonctionnalités

## Architecture

- **Hook**: `useRoomPricing` - contient toute la logique métier
- **Composant**: `RoomPricingSimple` - interface utilisateur avec LabelBlock
- **Sub-composant**: `RoomPricingCard` - carte individuelle pour chaque chambre

## APIs utilisées

- `/api/hostings/roomType?hostingId=${hostingId}` - récupération des chambres
- `/api/hostings/ageTypes?hostingId=${hostingId}` - récupération des types d'âge

## Interface de données

```typescript
interface RoomPricing {
  roomId: string;
  basePrice: number;
  minimumPrice: number;
  adultsCount: number;
  adultPrices: { price: number; position: number }[];
  additionalAgeTypes: { ageTypeId: string; price: number; position: number }[];
}
```

## Actions disponibles

- `updateAdultPrice(roomId, adultIndex, price)` - modifier le prix d'un adulte spécifique
- `addAgeType(roomId, ageTypeId)` - ajouter un type d'âge (permet multiples instances)
- `getAgeTypeLabel(ageType, position)` - génère les labels intelligents (enfant 1, 2, 3...)
- Toutes les autres actions existantes pour la gestion complète
