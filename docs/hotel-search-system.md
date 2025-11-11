# Recherche d'Hôtels - Schémas de Données

## Concept clé : pricingDate

**pricingDate** = Date d'achat des chambres (versioning), **PAS** une date de séjour.

```
Période: 01/12/2025 → 31/12/2025
Achats:
  - 01/01/2025: 10 chambres à 100€ (pricingDate #1)
  - 15/01/2025: 5 chambres à 120€  (pricingDate #2)
```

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
    id: string
    title: string
    address: string
    city: string
    country: string
    stars: number
    photo: string | null
    latitude: number | null
    longitude: number | null

    // Périodes de tarification
    periods: Period[]
  }
}

interface Period {
  periodId: string
  periodName: string
  startDate: Date        // Période de séjour
  endDate: Date          // Période de séjour
  currency: string
  minStay: number
  maxStay: number

  purchaseDates: PurchaseDate[]  // Versions d'achat
}

interface PurchaseDate {
  pricingDateId: string
  purchaseDate: Date     // Date d'achat/définition (versioning)

  rooms: Room[]
}

interface Room {
  roomId: string
  roomName: string
  capacity: number       // Nombre d'adultes (calculé depuis les lits)
  quantity: number       // Chambres disponibles

  prices: Price[]        // Prix par type d'âge
}

interface Price {
  ageTypeId: string
  ageTypeLabel: string   // "Adulte", "Enfant", "Bébé"
  minAge: number
  maxAge: number
  ageUnit: "YEARS" | "MONTHS"
  price: number
  position: number       // Position dans la combinaison
  sellingPrice: number
  purchasePrice: number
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
          "purchaseDate": "2025-01-15",  // Achat du 15 janvier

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
          "purchaseDate": "2025-02-01",  // Achat du 1er février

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
hosting.periods.forEach(period => {
  period.purchaseDates.forEach(purchase => {
    console.log(`Achat du ${purchase.purchaseDate}`);
    purchase.rooms.forEach(room => {
      console.log(`${room.roomName}: ${room.quantity} dispos`);
    });
  });
});

// Prendre le premier achat (plus ancien)
const firstPurchase = period.purchaseDates[0];

// Calculer prix total (2 adultes + 1 enfant)
const adultPrice = room.prices.find(p => p.ageTypeLabel === "Adulte");
const childPrice = room.prices.find(p => p.ageTypeLabel === "Enfant");
const total = (adultPrice.sellingPrice * 2) + (childPrice.sellingPrice * 1);
```

---

## Points clés

| Concept | Valeur |
|---------|--------|
| **pricingDate** | Date d'achat (versioning), pas date de séjour |
| **capacity** | Adultes uniquement (depuis lits) |
| **purchaseDates** | Triés ASC (plus ancien = premier) |
| **quantity** | Nombre de chambres de cet achat |
| **Filtres** | Type SALE uniquement |

---

## Fichiers

- `/repository/hosting/queries.ts` - Requête Prisma
- `/services/reservation/hosting.ts` - Post-processing
- `/types/reservation/hotelSearch.ts` - Types & validation
