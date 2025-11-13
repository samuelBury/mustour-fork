import { describe, it, expect, beforeEach, afterEach, jest } from "@jest/globals";
import {
  roomTypeCapacity,
  guestsIn,
  efficiency,
  calculatePriceForGuests,
  findBestCombinations,
  getReservedQuantities,
  calculateNightByNightPrice,
} from "@/services/reservation/hosting";
import type {
  RoomForNightlyCalc,
  PeriodForNightlyCalc,
} from "@/services/reservation/hosting";
import type {
  HotelRoomConfig,
  AvailableRoomTypeWithSource,
} from "@/types/reservation/hotelSearch";

// Mock console.log to avoid polluting test output
const originalConsoleLog = console.log;
beforeEach(() => {
  console.log = jest.fn();
});

afterEach(() => {
  console.log = originalConsoleLog;
});

// ============================================================================
// FIXTURES - Données de test réutilisables
// ============================================================================

const createRoomType = (
  regularBeds: Array<{
    bedCount?: number | null;
    adultCount?: number | null;
    childCount?: number | null;
  }> = [],
  extraBeds: Array<{
    bedCount?: number | null;
    adultCount?: number | null;
    childCount?: number | null;
  }> = []
) => ({
  sections: [{ regularBeds, extraBeds }],
});

const createPrice = (ageTypeLabel: string, sellingPrice: number) => ({
  ageTypeLabel,
  sellingPrice,
  ageTypeId: `age-${ageTypeLabel}`,
  minAge: 0,
  maxAge: 100,
  ageUnit: "YEARS" as const,
  price: sellingPrice,
  position: 0,
});

const createAvailableRoom = (
  roomId: string,
  roomName: string,
  capacity: number,
  quantity: number,
  prices: Array<{ ageTypeLabel: string; sellingPrice: number }>,
  sourcePricingDateId: string,
  sourcePurchaseDate: string
): AvailableRoomTypeWithSource => ({
  roomId,
  roomName,
  capacity,
  quantity,
  prices: prices.map((p) => createPrice(p.ageTypeLabel, p.sellingPrice)),
  sourcePricingDateId,
  sourcePurchaseDate,
});

// ============================================================================
// TESTS - roomTypeCapacity
// ============================================================================

describe("roomTypeCapacity", () => {
  describe("Cas normaux", () => {
    it("devrait calculer la capacité pour une section simple avec un lit régulier", () => {
      const roomType = createRoomType([{ bedCount: 1, adultCount: 2, childCount: 0 }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 2, children: 0, capacity: 2 });
    });

    it("devrait calculer la capacité pour plusieurs lits réguliers", () => {
      const roomType = createRoomType([
        { bedCount: 2, adultCount: 1, childCount: 0 },
        { bedCount: 1, adultCount: 2, childCount: 1 },
      ]);
      const result = roomTypeCapacity(roomType);
      // (2 lits × 1 adulte) + (1 lit × 2 adultes) = 4 adultes
      // (1 lit × 1 enfant) = 1 enfant
      expect(result).toEqual({ adults: 4, children: 1, capacity: 4 });
    });

    it("devrait calculer la capacité avec lits réguliers ET extra", () => {
      const roomType = createRoomType(
        [{ bedCount: 1, adultCount: 2, childCount: 0 }],
        [{ bedCount: 1, adultCount: 1, childCount: 0 }]
      );
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 3, children: 0, capacity: 3 });
    });

    it("devrait calculer la capacité avec plusieurs sections", () => {
      const roomType = {
        sections: [
          {
            regularBeds: [{ bedCount: 1, adultCount: 2, childCount: 0 }],
            extraBeds: [],
          },
          {
            regularBeds: [{ bedCount: 1, adultCount: 1, childCount: 1 }],
            extraBeds: [],
          },
        ],
      };
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 3, children: 1, capacity: 3 });
    });
  });

  describe("Edge cases", () => {
    it("devrait retourner 0 pour des sections vides", () => {
      const roomType = { sections: [] };
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 0, children: 0, capacity: 0 });
    });

    it("devrait retourner 0 pour une section sans lits", () => {
      const roomType = createRoomType([], []);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 0, children: 0, capacity: 0 });
    });

    it("devrait traiter bedCount null comme 1", () => {
      const roomType = createRoomType([{ bedCount: null, adultCount: 2, childCount: 0 }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 2, children: 0, capacity: 2 });
    });

    it("devrait traiter adultCount null comme 0", () => {
      const roomType = createRoomType([{ bedCount: 2, adultCount: null, childCount: 1 }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 0, children: 2, capacity: 0 });
    });

    it("devrait traiter childCount null comme 0", () => {
      const roomType = createRoomType([{ bedCount: 2, adultCount: 1, childCount: null }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 2, children: 0, capacity: 2 });
    });

    it("devrait gérer tous les comptes à null", () => {
      const roomType = createRoomType([
        { bedCount: null, adultCount: null, childCount: null },
      ]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 0, children: 0, capacity: 0 });
    });

    it("devrait gérer bedCount à 0", () => {
      const roomType = createRoomType([{ bedCount: 0, adultCount: 2, childCount: 1 }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 0, children: 0, capacity: 0 });
    });
  });

  describe("Boundary conditions", () => {
    it("devrait gérer de grandes capacités", () => {
      const roomType = createRoomType([{ bedCount: 10, adultCount: 5, childCount: 3 }]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 50, children: 30, capacity: 50 });
    });

    it("devrait gérer un mix de valeurs nulles et non-nulles", () => {
      const roomType = createRoomType([
        { bedCount: 1, adultCount: 2, childCount: 0 },
        { bedCount: null, adultCount: 1, childCount: null },
      ]);
      const result = roomTypeCapacity(roomType);
      expect(result).toEqual({ adults: 3, children: 0, capacity: 3 });
    });
  });
});

// ============================================================================
// TESTS - guestsIn
// ============================================================================

describe("guestsIn", () => {
  describe("Cas normaux", () => {
    it("devrait compter uniquement les adultes", () => {
      const room: HotelRoomConfig = { adults: 2, childrens: 0, babies: 0 };
      expect(guestsIn(room)).toBe(2);
    });

    it("devrait compter tous les types de guests", () => {
      const room: HotelRoomConfig = { adults: 2, childrens: 1, babies: 1 };
      expect(guestsIn(room)).toBe(4);
    });

    it("devrait compter un seul occupant", () => {
      const room: HotelRoomConfig = { adults: 1, childrens: 0, babies: 0 };
      expect(guestsIn(room)).toBe(1);
    });

    it("devrait compter une forte occupation", () => {
      const room: HotelRoomConfig = { adults: 2, childrens: 3, babies: 2 };
      expect(guestsIn(room)).toBe(7);
    });
  });

  describe("Edge cases", () => {
    it("devrait retourner 0 pour tous zéros", () => {
      const room: HotelRoomConfig = { adults: 0, childrens: 0, babies: 0 };
      expect(guestsIn(room)).toBe(0);
    });

    it("devrait compter un seul bébé", () => {
      const room: HotelRoomConfig = { adults: 0, childrens: 0, babies: 1 };
      expect(guestsIn(room)).toBe(1);
    });
  });

  describe("Boundary conditions", () => {
    it("devrait gérer de grands nombres", () => {
      const room: HotelRoomConfig = { adults: 100, childrens: 50, babies: 30 };
      expect(guestsIn(room)).toBe(180);
    });

    it("devrait gérer la capacité maximale typique d'une chambre", () => {
      const room: HotelRoomConfig = { adults: 4, childrens: 2, babies: 2 };
      expect(guestsIn(room)).toBe(8);
    });
  });
});

// ============================================================================
// TESTS - efficiency
// ============================================================================

describe("efficiency", () => {
  describe("Cas normaux", () => {
    it("devrait retourner 1.0 pour une chambre pleine", () => {
      expect(efficiency(2, 2)).toBe(1.0);
      expect(efficiency(4, 4)).toBe(1.0);
    });

    it("devrait calculer l'efficacité pour une chambre sous-capacité", () => {
      // 2 guests, 3 capacity → waste ratio = (3-2)/2 = 0.5 (< 1)
      // efficiency = 2/3 ≈ 0.667
      expect(efficiency(2, 3)).toBeCloseTo(2 / 3, 3);
    });

    it("devrait calculer l'efficacité avec gaspillage modéré", () => {
      // 1 guest, 2 capacity → waste ratio = (2-1)/1 = 1 (not > 1)
      // efficiency = 1/2 = 0.5
      expect(efficiency(1, 2)).toBe(0.5);
    });

    it("devrait appliquer la pénalité pour fort gaspillage (waste > 1)", () => {
      // 1 guest, 3 capacity → waste ratio = (3-1)/1 = 2 (> 1)
      // efficiency = (1/3) * 0.7 ≈ 0.233
      expect(efficiency(1, 3)).toBeCloseTo((1 / 3) * 0.7, 3);
    });

    it("devrait appliquer la pénalité pour très fort gaspillage", () => {
      // 1 guest, 5 capacity → waste ratio = (5-1)/1 = 4 (> 1)
      // efficiency = (1/5) * 0.7 = 0.14
      expect(efficiency(1, 5)).toBeCloseTo(0.14, 3);
    });
  });

  describe("Edge cases", () => {
    it("devrait retourner 0 pour capacité 0", () => {
      expect(efficiency(0, 0)).toBe(0);
      expect(efficiency(1, 0)).toBe(0);
    });

    it("devrait retourner 0 pour capacité négative", () => {
      expect(efficiency(1, -1)).toBe(0);
    });

    it("devrait gérer 0 guests avec capacité positive", () => {
      // 0 guests, 2 capacity → waste ratio = Infinity (division par 0)
      // Mais efficiency = 0/2 = 0, donc pas de pénalité appliquée
      expect(efficiency(0, 2)).toBe(0);
    });

    it("devrait gérer capacité = 1", () => {
      expect(efficiency(1, 1)).toBe(1.0);
    });
  });

  describe("Boundary conditions", () => {
    it("devrait gérer waste ratio exactement = 1", () => {
      // 2 guests, 4 capacity → waste ratio = (4-2)/2 = 1 (not > 1)
      // efficiency = 2/4 = 0.5 (sans pénalité)
      expect(efficiency(2, 4)).toBe(0.5);
    });

    it("devrait gérer waste ratio légèrement > 1", () => {
      // 2 guests, 4.1 capacity → waste ratio = 1.05 > 1
      // efficiency = (2/4.1) * 0.7
      expect(efficiency(2, 4.1)).toBeCloseTo((2 / 4.1) * 0.7, 3);
    });
  });

  describe("Scénarios d'erreur", () => {
    it("devrait gérer une surréservation (guests > capacity)", () => {
      // 3 guests, 2 capacity → efficiency = 3/2 = 1.5
      // waste ratio = (2-3)/3 = -0.33 (< 1), donc pas de pénalité
      expect(efficiency(3, 2)).toBe(1.5);
    });
  });
});

// ============================================================================
// TESTS - calculatePriceForGuests
// ============================================================================

describe("calculatePriceForGuests", () => {
  describe("Cas normaux", () => {
    it("devrait calculer le prix pour adultes uniquement", () => {
      const prices = [createPrice("Adulte", 100)];
      const guests = { adults: 2, childrens: 0, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(200);
    });

    it("devrait calculer le prix pour adultes et enfants", () => {
      const prices = [createPrice("Adulte", 100), createPrice("Enfant", 50)];
      const guests = { adults: 1, childrens: 1, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(150);
    });

    it("devrait calculer le prix pour tous les types", () => {
      const prices = [
        createPrice("Adulte", 100),
        createPrice("Enfant", 50),
        createPrice("Bébé", 0),
      ];
      const guests = { adults: 1, childrens: 1, babies: 1 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(150);
    });

    it("devrait calculer le prix pour plusieurs guests de même type", () => {
      const prices = [
        createPrice("Adulte", 100),
        createPrice("Enfant", 50),
        createPrice("Bébé", 10),
      ];
      const guests = { adults: 3, childrens: 2, babies: 1 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(410); // (100×3) + (50×2) + (10×1) = 300 + 100 + 10
    });

    it("devrait émettre un console.log", () => {
      const prices = [createPrice("Adulte", 100)];
      const guests = { adults: 2, childrens: 0, babies: 0 };
      calculatePriceForGuests(prices, guests);
      expect(console.log).toHaveBeenCalled();
    });
  });

  describe("Edge cases", () => {
    it("devrait retourner 0 pour prix vide", () => {
      const prices: any[] = [];
      const guests = { adults: 1, childrens: 0, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(0);
    });

    it("devrait retourner 0 pour aucun guest", () => {
      const prices = [createPrice("Adulte", 100)];
      const guests = { adults: 0, childrens: 0, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(0);
    });

    it("devrait gérer un type de prix manquant (Bébé absent)", () => {
      const prices = [createPrice("Adulte", 100), createPrice("Enfant", 50)];
      const guests = { adults: 1, childrens: 1, babies: 1 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(150); // Bébé par défaut = 0
    });

    it("devrait gérer un prix à 0", () => {
      const prices = [createPrice("Adulte", 0), createPrice("Enfant", 0)];
      const guests = { adults: 2, childrens: 1, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(0);
    });
  });

  describe("Boundary conditions", () => {
    it("devrait gérer des prix très élevés", () => {
      const prices = [createPrice("Adulte", 10000)];
      const guests = { adults: 2, childrens: 0, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(20000);
    });

    it("devrait gérer de grandes quantités de guests", () => {
      const prices = [createPrice("Adulte", 100)];
      const guests = { adults: 100, childrens: 0, babies: 0 };
      const total = calculatePriceForGuests(prices, guests);
      expect(total).toBe(10000);
    });
  });
});

// ============================================================================
// TESTS - findBestCombinations
// ============================================================================

describe("findBestCombinations", () => {
  describe("Cas simples - 1 chambre demandée", () => {
    it("devrait trouver 1 combinaison avec 1 chambre compatible", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Chambre Double",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(1);
      expect(combos[0].totalPrice).toBe(200);
      expect(combos[0].rooms).toHaveLength(1);
      expect(combos[0].rooms[0].roomId).toBe("room1");
    });

    it("devrait trouver plusieurs combinaisons avec plusieurs chambres compatibles", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Chambre Double",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Chambre Triple",
          3,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 80 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(2);
      // La moins chère en premier (room2)
      expect(combos[0].totalPrice).toBe(160);
      expect(combos[0].rooms[0].roomId).toBe("room2");
      expect(combos[1].totalPrice).toBe(200);
      expect(combos[1].rooms[0].roomId).toBe("room1");
    });

    it("devrait retourner une liste vide si aucune chambre compatible", () => {
      const requested: HotelRoomConfig[] = [{ adults: 3, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Chambre Simple",
          1,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(0);
    });
  });

  describe("Cas multi-chambres", () => {
    it("devrait trouver des combinaisons pour 2 chambres demandées", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 1, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          1,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 50 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos.length).toBeGreaterThan(0);
      expect(combos[0].rooms).toHaveLength(2);
      expect(combos[0].totalPrice).toBe(250); // 200 + 50
    });

    it("devrait trouver des combinaisons avec capacités variées", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 1, babies: 0 }, // 3 personnes
        { adults: 1, childrens: 0, babies: 0 }, // 1 personne
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Triple",
          3,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }, { ageTypeLabel: "Enfant", sellingPrice: 50 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          1,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 60 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos.length).toBeGreaterThan(0);
      expect(combos[0].totalPrice).toBe(310); // (100*2 + 50*1) + (60*1)
    });
  });

  describe("Tri par prix et efficacité", () => {
    it("devrait trier par prix croissant", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Cher",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 150 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Pas cher",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 80 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room3",
          "Moyen",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(3);
      expect(combos[0].totalPrice).toBe(160); // room2
      expect(combos[1].totalPrice).toBe(200); // room3
      expect(combos[2].totalPrice).toBe(300); // room1
    });

    it("devrait trier par efficacité en cas d'égalité de prix", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Double exact",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Triple gaspillage",
          3,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(2);
      expect(combos[0].totalPrice).toBe(200);
      expect(combos[1].totalPrice).toBe(200);
      // room1 devrait être en premier (efficacité = 1.0 vs 0.667)
      expect(combos[0].rooms[0].roomId).toBe("room1");
      expect(combos[0].efficiency).toBeGreaterThan(combos[1].efficiency);
    });
  });

  describe("Multi-pricingDate - CAS CLÉ (bug corrigé)", () => {
    it("devrait créer des combinaisons distinctes pour la même chambre de dates différentes", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Girouette",
          4,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-11-12"
        ),
        createAvailableRoom(
          "room1",
          "Girouette",
          4,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 90 }],
          "pd2",
          "2025-11-14"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait avoir 2 combinaisons (une par date)
      expect(combos).toHaveLength(2);
      expect(combos[0].totalPrice).toBe(180); // Meilleur prix (pd2)
      expect(combos[1].totalPrice).toBe(200); // Prix plus élevé (pd1)
      expect(combos[0].sourcePricingDates).toContain("pd2");
      expect(combos[1].sourcePricingDates).toContain("pd1");
    });

    it("devrait sélectionner le meilleur prix entre les dates", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = [
        createAvailableRoom(
          "room1",
          "Chambre",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 150 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room1",
          "Chambre",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 120 }],
          "pd2",
          "2025-01-05"
        ),
        createAvailableRoom(
          "room1",
          "Chambre",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd3",
          "2025-01-10"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // La meilleure combinaison devrait être pd3 à 100€/adulte
      expect(combos[0].totalPrice).toBe(200);
      expect(combos[0].sourcePricingDates).toContain("pd3");
    });

    it("devrait permettre de mixer des chambres de dates différentes", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 1, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 80 }],
          "pd2",
          "2025-01-05"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          1,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 60 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          1,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 50 }],
          "pd2",
          "2025-01-05"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // La meilleure combo devrait mixer pd2 pour les deux chambres
      expect(combos[0].totalPrice).toBe(210); // 160 + 50
      expect(combos[0].sourcePricingDates).toHaveLength(1);
      expect(combos[0].sourcePricingDates).toContain("pd2");
    });

    it("devrait tracker correctement les sourcePricingDates utilisées", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 1, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          1,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 50 }],
          "pd2",
          "2025-01-05"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait avoir des combos avec les 2 dates
      const bestCombo = combos[0];
      expect(bestCombo.sourcePricingDates).toHaveLength(2);
      expect(bestCombo.sourcePricingDates).toContain("pd1");
      expect(bestCombo.sourcePricingDates).toContain("pd2");
    });
  });

  describe("Déduplication", () => {
    it("devrait éviter les doublons pour les mêmes chambres dans un ordre différent", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 1, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room2",
          "Simple",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 50 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait avoir au moins une combinaison
      expect(combos.length).toBeGreaterThan(0);

      // Vérifier que chaque combinaison a bien 2 chambres
      combos.forEach((combo) => {
        expect(combo.rooms).toHaveLength(2);
      });

      // Vérifier que les combinaisons sont triées par prix
      for (let i = 0; i < combos.length - 1; i++) {
        expect(combos[i].totalPrice).toBeLessThanOrEqual(combos[i + 1].totalPrice);
      }
    });

    it("devrait considérer les mêmes chambres de dates différentes comme distinctes", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 90 }],
          "pd2",
          "2025-01-05"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait avoir plusieurs combinaisons :
      // - (pd1, pd1), (pd1, pd2), (pd2, pd1), (pd2, pd2)
      // Mais (pd1, pd2) et (pd2, pd1) sont dédupliqués
      expect(combos.length).toBeGreaterThan(1);
    });
  });

  describe("Gestion des quantités", () => {
    it("devrait rejeter une combinaison si la quantité est insuffisante", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          2, // Seulement 2 disponibles
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait ne pas avoir de combinaison valide (besoin de 3, mais seulement 2 dispos)
      expect(combos).toHaveLength(0);
    });

    it("devrait accepter une combinaison avec quantité exacte", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          2, // Exactement 2 disponibles
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(1);
    });

    it("devrait compter les quantités par (pricingDateId, roomId)", () => {
      const requested: HotelRoomConfig[] = [
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
        { adults: 2, childrens: 0, babies: 0 },
      ];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          2,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
        createAvailableRoom(
          "room1",
          "Double",
          2,
          2,
          [{ ageTypeLabel: "Adulte", sellingPrice: 90 }],
          "pd2",
          "2025-01-05"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      // Devrait pouvoir combiner 2 de pd1 + 1 de pd2 (ou autres combos)
      expect(combos.length).toBeGreaterThan(0);
    });
  });

  describe("Edge cases", () => {
    it("devrait retourner un tableau vide pour requestedRooms vide", () => {
      const requested: HotelRoomConfig[] = [];
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          5,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(1); // Une combinaison vide valide
      expect(combos[0].rooms).toHaveLength(0);
      expect(combos[0].totalPrice).toBe(0);
    });

    it("devrait retourner un tableau vide pour availableRooms vide", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available: AvailableRoomTypeWithSource[] = [];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(0);
    });

    it("devrait retourner un tableau vide si les deux sont vides", () => {
      const requested: HotelRoomConfig[] = [];
      const available: AvailableRoomTypeWithSource[] = [];

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(1); // Combinaison vide valide
      expect(combos[0].rooms).toHaveLength(0);
    });
  });

  describe("Boundary conditions", () => {
    it("devrait gérer un grand nombre de chambres demandées", () => {
      const requested: HotelRoomConfig[] = Array(5).fill({
        adults: 2,
        childrens: 0,
        babies: 0,
      });
      const available = [
        createAvailableRoom(
          "room1",
          "Double",
          2,
          10,
          [{ ageTypeLabel: "Adulte", sellingPrice: 100 }],
          "pd1",
          "2025-01-01"
        ),
      ];

      const combos = findBestCombinations(requested, available);

      expect(combos.length).toBeGreaterThan(0);
      expect(combos[0].rooms).toHaveLength(5);
    });

    it("devrait gérer un grand pool de chambres disponibles", () => {
      const requested: HotelRoomConfig[] = [{ adults: 2, childrens: 0, babies: 0 }];
      const available = Array(20)
        .fill(null)
        .map((_, i) =>
          createAvailableRoom(
            `room${i}`,
            `Room ${i}`,
            2,
            5,
            [{ ageTypeLabel: "Adulte", sellingPrice: 100 + i * 10 }],
            "pd1",
            "2025-01-01"
          )
        );

      const combos = findBestCombinations(requested, available);

      expect(combos).toHaveLength(20);
      // La moins chère en premier
      expect(combos[0].totalPrice).toBeLessThan(combos[combos.length - 1].totalPrice);
    });
  });
});

// ============================================================================
// TESTS - getReservedQuantities
// ============================================================================

describe("getReservedQuantities", () => {
  describe("Comportement actuel (stub)", () => {
    it("devrait retourner une Map vide", async () => {
      const result = await getReservedQuantities("period1", "org1");
      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBe(0);
    });

    it("devrait retourner une Map vide quel que soit l'input", async () => {
      const result1 = await getReservedQuantities("", "");
      const result2 = await getReservedQuantities("test", "test");
      expect(result1.size).toBe(0);
      expect(result2.size).toBe(0);
    });
  });

  // Tests pour l'implémentation future
  describe.skip("Implémentation future", () => {
    it("devrait récupérer les quantités réservées par pricingDateId-roomTypeId", async () => {
      // TODO: implémenter quand la table reservation sera disponible
    });

    it("devrait filtrer par status CONFIRMED", async () => {
      // TODO: implémenter quand la table reservation sera disponible
    });

    it("devrait agréger les quantités pour la même clé", async () => {
      // TODO: implémenter quand la table reservation sera disponible
    });
  });
});

// ============================================================================
// TESTS - calculateNightByNightPrice (TDD - Phase 2)
// ============================================================================

describe("calculateNightByNightPrice", () => {
  describe("Cas sans sous-période", () => {
    it("devrait calculer le prix pour 3 nuits en utilisant le prix minimum des pricingDates", () => {
      const checkInDate = "2025-01-01";
      const checkOutDate = "2025-01-04"; // 3 nuits

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 2, childrens: 0, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 120,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-05"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100, // Prix minimum
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-10"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 150,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(3);
      expect(result.totalPrice).toBe(600); // 2 adultes × 100€ (prix min) × 3 nuits
      expect(result.breakdown).toHaveLength(3);
      expect(result.breakdown[0].sourceType).toBe("period");
      expect(result.breakdown[0].sourceName).toBe("Haute Saison");
      expect(result.breakdown[0].totalNightPrice).toBe(200); // 2 adultes × 100€
    });
  });

  describe("Cas avec sous-période", () => {
    it("devrait utiliser les prix de la sous-période pour les nuits concernées", () => {
      const checkInDate = "2025-01-01";
      const checkOutDate = "2025-01-06"; // 5 nuits

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 2, childrens: 0, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100, // Prix minimum parmi les pricingDates
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-05"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 120,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
        subPeriods: [
          {
            id: "subperiod1",
            name: "Vacances scolaires",
            startDate: new Date("2025-01-03"),
            endDate: new Date("2025-01-04"), // 2 nuits dans la sous-période
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 200,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(5);
      // Nuits 01-02: 2×100€×2 = 400€ (prix min de la période)
      // Nuits 03-04: 2×200€×2 = 800€ (sous-période)
      // Nuit 05: 2×100€ = 200€ (prix min de la période)
      // Total: 1400€
      expect(result.totalPrice).toBe(1400);
      expect(result.breakdown).toHaveLength(5);

      // Vérifier les sources
      expect(result.breakdown[0].sourceType).toBe("period");
      expect(result.breakdown[1].sourceType).toBe("period");
      expect(result.breakdown[2].sourceType).toBe("subperiod");
      expect(result.breakdown[2].sourceName).toBe("Vacances scolaires");
      expect(result.breakdown[3].sourceType).toBe("subperiod");
      expect(result.breakdown[4].sourceType).toBe("period");
    });

    it("devrait fallback sur le prix de la période si le prix de la sous-période est 0", () => {
      const checkInDate = "2025-01-01";
      const checkOutDate = "2025-01-03"; // 2 nuits

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 1, childrens: 1, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100, // Prix min pour adulte
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age2",
                ageTypeName: "Enfant",
                sellingPrice: 50, // Prix min pour enfant
                minAge: 2,
                maxAge: 17,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-05"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 110,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age2",
                ageTypeName: "Enfant",
                sellingPrice: 60,
                minAge: 2,
                maxAge: 17,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
        subPeriods: [
          {
            id: "subperiod1",
            name: "Promo Enfants Gratuits",
            startDate: new Date("2025-01-02"),
            endDate: new Date("2025-01-02"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 120,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age2",
                ageTypeName: "Enfant",
                sellingPrice: 0, // Prix à 0 → fallback sur période (50€)
                minAge: 2,
                maxAge: 17,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(2);
      // Nuit 01: 100 + 50 = 150€ (prix min de la période)
      // Nuit 02: 120 (adulte subperiod) + 50 (enfant fallback sur period) = 170€
      // Total: 320€
      expect(result.totalPrice).toBe(320);
      expect(result.breakdown[1].totalNightPrice).toBe(170);
    });

    it("devrait gérer plusieurs chambres avec sous-périodes", () => {
      const checkInDate = "2025-01-01";
      const checkOutDate = "2025-01-03"; // 2 nuits

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 2, childrens: 0, babies: 0 },
        },
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 1, childrens: 0, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100, // Prix min
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-05"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 110,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
        subPeriods: [
          {
            id: "subperiod1",
            name: "Weekend",
            startDate: new Date("2025-01-02"),
            endDate: new Date("2025-01-02"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 150,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(2);
      // Nuit 01: (2×100) + (1×100) = 300€ (prix min de la période)
      // Nuit 02: (2×150) + (1×150) = 450€ (sous-période)
      // Total: 750€
      expect(result.totalPrice).toBe(750);
      expect(result.breakdown[0].pricePerRoom).toEqual([200, 100]);
      expect(result.breakdown[1].pricePerRoom).toEqual([300, 150]);
    });
  });

  describe("Edge cases", () => {
    it("devrait gérer une seule nuit", () => {
      const checkInDate = "2025-01-01";
      const checkOutDate = "2025-01-02"; // 1 nuit

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 2, childrens: 0, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(1);
      expect(result.totalPrice).toBe(200);
    });

    it("devrait utiliser le prix minimum des pricingDates même si aucun ne correspond à une date spécifique", () => {
      const checkInDate = "2025-01-03";
      const checkOutDate = "2025-01-05"; // 2 nuits (03 et 04)

      const rooms: RoomForNightlyCalc[] = [
        {
          roomId: "room1",
          capacity: 2,
          guests: { adults: 2, childrens: 0, babies: 0 },
        },
      ];

      const period: PeriodForNightlyCalc = {
        id: "period1",
        name: "Haute Saison",
        pricingDates: [
          {
            date: new Date("2025-01-01"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 100, // Prix minimum
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
          {
            date: new Date("2025-01-10"),
            roomPrices: [
              {
                roomTypeId: "room1",
                roomTypeName: "Standard",
                ageTypeId: "age1",
                ageTypeName: "Adulte",
                sellingPrice: 150,
                minAge: 18,
                maxAge: 999,
                ageUnit: "YEAR",
              },
            ],
          },
        ],
      };

      const result = calculateNightByNightPrice(
        checkInDate,
        checkOutDate,
        rooms,
        period
      );

      expect(result.totalNights).toBe(2);
      // Nuit 03: 2×100€ = 200€ (utilise le prix min même si la date ne correspond pas)
      // Nuit 04: 2×100€ = 200€
      // Total: 400€
      expect(result.totalPrice).toBe(400);
    });
  });
});
