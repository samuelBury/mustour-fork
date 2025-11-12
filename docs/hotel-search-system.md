# Recherche d'Hôtels - Schémas de Données

## Concept clé : pricingDate

**pricingDate** = Date d'achat des chambres (versioning), **PAS** une date de séjour.

Le tour operator peut acheter plusieurs lots de chambres à des moments différents pour la même période de séjour. Chaque achat a ses propres prix et quantités.

### Exemple concret :

```
Période de séjour: 01/12/2025 → 31/12/2025

Achat #1 (pricingDate #1) - 12/11/2024:
  - Le tour operator achète 20 chambres à 200€/adulte
  - Il les vend toutes

Achat #2 (pricingDate #2) - 20/11/2024:
  - Le tour operator rachète 10 chambres pour la même période
  - Prix différent : 300€/adulte (le fournisseur a augmenté ses prix)
  - Nouvelle pricingDate créée pour séparer les deux achats

Résultat:
  - 2 pricingDates distinctes pour la même période
  - Prix et quantités différents
  - L'algorithme trouve la meilleure combinaison de prix
```

### Relation avec les sous-périodes

Les **sous-périodes** modifient les prix à l'intérieur d'une période pour des plages de dates spécifiques (week-ends, jours fériés, etc.). Elles sont indépendantes des pricingDates :

- **pricingDates** : Versioning des achats du tour operator
- **subPeriods** : Variations tarifaires calendaires (week-ends, etc.)

Les deux systèmes coexistent et se combinent pour calculer le prix final.

---

## Structure de la réponse API

```
Hosting
  └─ periods[]
      └─ purchaseDates[]  (triées par date ASC - plus ancien d'abord)
          └─ rooms[]
              └─ prices[]
```

---

## Schéma complet

```typescript
interface HotelSearchResponse {
  hosting: {
    // Info hôtel
    id: string;
    title: string;
    address: string;
    city: string;
    country: string;
    stars: number;
    photo: string | null;
    latitude: number | null;
    longitude: number | null;

    // Périodes de tarification
    periods: Period[];
  };
}

interface Period {
  periodId: string;
  periodName: string;
  startDate: Date; // Période de séjour
  endDate: Date; // Période de séjour
  currency: string;
  minStay: number;
  maxStay: number;

  purchaseDates: PurchaseDate[]; // Versions d'achat
}

interface PurchaseDate {
  pricingDateId: string;
  purchaseDate: Date; // Date d'achat/définition (versioning)

  rooms: Room[];
}

interface Room {
  roomId: string;
  roomName: string;
  capacity: number; // Nombre d'adultes (calculé depuis les lits)
  quantity: number; // Chambres disponibles

  prices: Price[]; // Prix par type d'âge
}

interface Price {
  ageTypeId: string;
  ageTypeLabel: string; // "Adulte", "Enfant", "Bébé"
  minAge: number;
  maxAge: number;
  ageUnit: "YEARS" | "MONTHS";
  price: number;
  position: number; // Position dans la combinaison
  sellingPrice: number;
  purchasePrice: number;
}
```

---

## Exemple JSON

```json
{
  "id": "hotel-1",
  "title": "Hôtel du Soleil",
  "city": "Nice",
  "stars": 4,
  "periods": [
    {
      "periodId": "period-1",
      "periodName": "Haute saison",
      "startDate": "2025-06-01",
      "endDate": "2025-09-30",
      "currency": "EUR",
      "minStay": 3,
      "maxStay": 14,

      "purchaseDates": [
        {
          "pricingDateId": "pd-1",
          "purchaseDate": "2025-01-15", // Achat du 15 janvier

          "rooms": [
            {
              "roomId": "room-1",
              "roomName": "Double Standard",
              "capacity": 2,
              "quantity": 10,

              "prices": [
                {
                  "ageTypeId": "age-1",
                  "ageTypeLabel": "Adulte",
                  "minAge": 18,
                  "maxAge": 99,
                  "ageUnit": "YEARS",
                  "price": 150,
                  "position": 1,
                  "sellingPrice": 150,
                  "purchasePrice": 120
                },
                {
                  "ageTypeId": "age-2",
                  "ageTypeLabel": "Enfant",
                  "minAge": 2,
                  "maxAge": 17,
                  "ageUnit": "YEARS",
                  "price": 75,
                  "position": 2,
                  "sellingPrice": 75,
                  "purchasePrice": 60
                }
              ]
            }
          ]
        },
        {
          "pricingDateId": "pd-2",
          "purchaseDate": "2025-02-01", // Achat du 1er février

          "rooms": [
            {
              "roomId": "room-1",
              "roomName": "Double Standard",
              "capacity": 2,
              "quantity": 5,

              "prices": [
                {
                  "ageTypeLabel": "Adulte",
                  "sellingPrice": 180
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

---

## Calcul de capacité

```typescript
// Capacité = somme des adultes de tous les lits
capacity = Σ (bed.adultCount × bed.bedCount)

// Exemple:
Section 1:
  - 1 lit double (2 adultes) × 1 = 2 adultes
  - 1 lit simple (1 adulte) × 1  = 1 adulte
Total: 3 adultes
```

---

## Requête Prisma (simplifié)

```typescript
db.hosting.findMany({
  include: {
    pricingPeriods: {
      where: { /* chevauchement dates */ },
      include: {
        pricingDates: {
          where: { pricingType: "SALE" },
          include: {
            roomAvailabilities: {
              include: { roomType: { ... } }
            },
            roomPrices: {
              include: { ageType: true }
            }
          },
          orderBy: { date: "asc" }
        }
      }
    }
  }
})
```

---

## Usage Frontend

```typescript
// Afficher toutes les chambres
hosting.periods.forEach((period) => {
  period.purchaseDates.forEach((purchase) => {
    console.log(`Achat du ${purchase.purchaseDate}`);
    purchase.rooms.forEach((room) => {
      console.log(`${room.roomName}: ${room.quantity} dispos`);
    });
  });
});

// Prendre le premier achat (plus ancien)
const firstPurchase = period.purchaseDates[0];

// Calculer prix total (2 adultes + 1 enfant)
const adultPrice = room.prices.find((p) => p.ageTypeLabel === "Adulte");
const childPrice = room.prices.find((p) => p.ageTypeLabel === "Enfant");
const total = adultPrice.sellingPrice * 2 + childPrice.sellingPrice * 1;
```

---

## Points clés

| Concept           | Valeur                                        |
| ----------------- | --------------------------------------------- |
| **pricingDate**   | Date d'achat (versioning), pas date de séjour |
| **capacity**      | Adultes uniquement (depuis lits)              |
| **purchaseDates** | Triés ASC (plus ancien = premier)             |
| **quantity**      | Nombre de chambres de cet achat               |
| **Filtres**       | Type SALE uniquement                          |

---

## Fichiers

- `/repository/hosting/queries.ts` - Requête Prisma
- `/services/reservation/hosting.ts` - Post-processing
- `/types/reservation/hotelSearch.ts` - Types & validation

---

## Système Multi-PricingDate avec Optimisation Prix

### Concept

Le système agrège toutes les chambres disponibles de **TOUTES les pricingDates** d'une période pour trouver la combinaison **optimale par prix**.

### Nouveaux Types

```typescript
// Room avec métadonnées de source
interface AvailableRoomTypeWithSource extends AvailableRoomType {
  sourcePricingDateId: string; // D'où vient cette chambre
  sourcePurchaseDate: string; // Date d'achat pour traçabilité
}

// Chambre dans une combinaison
interface RoomInCombination {
  roomId: string;
  roomName: string;
  capacity: number;
  sourcePricingDateId: string; // Quelle pricingDate
  sourcePurchaseDate: string; // Date d'achat
  prices: Array<{
    ageTypeId: string;
    ageTypeName: string;
    minAge: number;
    maxAge: number;
    ageUnit: string;
    salePrice: number;
    position: number;
  }>;
}

// Combinaison complète
interface RoomCombination {
  efficiency: number; // Score d'efficience (0-1)
  totalPrice: number; // Prix total (critère principal)
  rooms: RoomInCombination[]; // Liste annotée des chambres
  sourcePricingDates: string[]; // PricingDates utilisées
}
```

### Algorithme de Matching

1. **Pool Global** : Agrégation de toutes les chambres disponibles de toutes les pricingDates
2. **Backtracking** : Exploration de toutes les combinaisons possibles
3. **Vérification Quantités** : Par `pricingDateId::roomId` (séparateur `::` pour éviter le bug UUID)
4. **Calcul Prix** : Somme des prix par type d'âge (Adulte, Enfant, Bébé)
5. **Tri** : Par prix total croissant, puis efficience décroissante

### Structure de Réponse

```typescript
{
  periods: [{
    periodId: string,
    periodName: string,
    startDate: string,
    endDate: string,
    currency: string,
    minStay: number | null,
    maxStay: number | null,

    // Compatible avec l'ancien format
    purchaseDates: [{
      pricingDateId: "multi-source",  // ID spécial
      purchaseDate: string,
      rooms: AvailableRoomTypeWithSource[],  // Pool global
      bestCombinations: RoomCombination[]    // Triées par prix
    }]
  }]
}
```

### Exemple de Résultat Multi-Source

```json
{
  "purchaseDates": [{
    "pricingDateId": "multi-source",
    "purchaseDate": "2025-01-01T00:00:00.000Z",
    "rooms": [
      // Toutes les chambres disponibles de toutes les pricingDates
      {
        "roomId": "room-1",
        "roomName": "Double",
        "capacity": 2,
        "quantity": 10,
        "sourcePricingDateId": "pd-1",
        "sourcePurchaseDate": "2025-01-01",
        "prices": [...]
      },
      {
        "roomId": "room-1",
        "roomName": "Double",
        "capacity": 2,
        "quantity": 5,
        "sourcePricingDateId": "pd-2",  // Même chambre, autre source
        "sourcePurchaseDate": "2025-01-15",
        "prices": [...] // Prix différents
      }
    ],
    "bestCombinations": [{
      "efficiency": 0.95,
      "totalPrice": 420,  // Optimisé !
      "sourcePricingDates": ["pd-1", "pd-2"],
      "rooms": [
        {
          "roomId": "room-1",
          "sourcePricingDateId": "pd-1",  // Prix le moins cher
          "salePrice": 100
        },
        {
          "roomId": "room-2",
          "sourcePricingDateId": "pd-2",  // Mix de sources
          "salePrice": 120
        }
      ]
    }]
  }]
}
```

### Bug Corrigé : Split UUID

**Problème** : Les UUIDs contiennent des tirets, le `split("-")` cassait les IDs.

**Solution** : Utilisation de `::` comme séparateur :

```typescript
// Création de la clé
const key = `${pricingDateId}::${roomId}`;

// Lecture
const [pricingDateId, roomId] = key.split("::");
```

### Avantages

- ✅ **Meilleur prix** : Trouve automatiquement la combinaison la moins chère
- ✅ **Multi-source** : Peut mixer des chambres de différentes pricingDates
- ✅ **Traçabilité** : Chaque chambre indique sa source
- ✅ **Compatible** : Structure `purchaseDates` maintenue pour le frontend
- ✅ **Évolutif** : Interface prête pour les réservations existantes
