import { AllotmentService } from "../allotment.service";
import { AllotmentData, AllotmentPriceDate } from "@/types/hostingPricing";

describe("AllotmentService - Price Dates", () => {
  const service = new AllotmentService();

  describe("Date ID handling", () => {
    it("should distinguish between new dates and existing dates", () => {
      const testData: AllotmentData = {
        companyName: "Test Company",
        subPeriods: [
          {
            startDate: new Date("2024-01-01"),
            endDate: new Date("2024-01-31"),
            priceDates: [
              {
                // Date existante avec ID valide de la DB
                dateId: "clxxxxx-yyyy-zzzz",
                date: new Date("2024-01-15"),
                selectedRoomIds: ["room1"],
                rooms: [
                  {
                    roomTypeId: "room1",
                    quantity: 5,
                    price: 100,
                    basePrice: 90,
                    minimumPrice: 80,
                  },
                ],
              },
              {
                // Nouvelle date sans ID
                date: new Date("2024-01-20"),
                selectedRoomIds: ["room2"],
                rooms: [
                  {
                    roomTypeId: "room2",
                    quantity: 3,
                    price: 120,
                    basePrice: 110,
                    minimumPrice: 100,
                  },
                ],
              },
              {
                // Date avec ID temporaire généré par le front (à ignorer)
                dateId: "price-date-1234567890-abc123",
                date: new Date("2024-01-25"),
                selectedRoomIds: ["room3"],
                rooms: [
                  {
                    roomTypeId: "room3",
                    quantity: 2,
                    price: 150,
                    basePrice: 140,
                    minimumPrice: 130,
                  },
                ],
              },
            ],
          },
        ],
      };

      // Test de la logique de filtrage
      const priceDates = testData.subPeriods[0].priceDates || [];
      
      const existingDates = priceDates.filter((pd) => 
        pd.dateId && !pd.dateId.startsWith('price-date-')
      );
      
      const newDates = priceDates.filter((pd) => 
        !pd.dateId || pd.dateId.startsWith('price-date-')
      );

      // Vérifications
      expect(existingDates).toHaveLength(1);
      expect(existingDates[0].dateId).toBe("clxxxxx-yyyy-zzzz");
      
      expect(newDates).toHaveLength(2);
      expect(newDates[0].date).toEqual(new Date("2024-01-20"));
      expect(newDates[1].date).toEqual(new Date("2024-01-25"));
    });

    it("should handle empty priceDates arrays", () => {
      const testData: AllotmentData = {
        companyName: "Test Company",
        subPeriods: [
          {
            startDate: new Date("2024-01-01"),
            endDate: new Date("2024-01-31"),
            priceDates: [],
          },
        ],
      };

      const priceDates = testData.subPeriods[0].priceDates || [];
      const existingDates = priceDates.filter((pd) => 
        pd.dateId && !pd.dateId.startsWith('price-date-')
      );
      const newDates = priceDates.filter((pd) => 
        !pd.dateId || pd.dateId.startsWith('price-date-')
      );

      expect(existingDates).toHaveLength(0);
      expect(newDates).toHaveLength(0);
    });

    it("should handle undefined priceDates", () => {
      const testData: AllotmentData = {
        companyName: "Test Company",
        subPeriods: [
          {
            startDate: new Date("2024-01-01"),
            endDate: new Date("2024-01-31"),
            priceDates: undefined as any,
          },
        ],
      };

      const priceDates = testData.subPeriods[0].priceDates || [];
      expect(priceDates).toEqual([]);
    });
  });
});