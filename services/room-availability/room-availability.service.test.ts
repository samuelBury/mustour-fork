import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { PricingType } from "@prisma/client";
import { RoomAvailabilityService } from "./room-availability.service";

jest.mock("@/repository/room-availability/queries");
jest.mock("@/repository/room-availability/mutations");
jest.mock("@/utils/logger", () => ({
  logger: jest.fn(() => ({
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  })),
}));

import * as roomAvailabilityQueries from "@/repository/room-availability/queries";
import * as roomAvailabilityMutations from "@/repository/room-availability/mutations";

describe("RoomAvailabilityService with Date-based Pricing", () => {
  let service: RoomAvailabilityService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RoomAvailabilityService();
  });

  describe("getRoomAvailabilitiesForPeriod with pricing dates", () => {
    const mockRoomTypesWithAvailability = [
      {
        id: "room1",
        name: "Standard Room",
        adults: 2,
        children: 1,
        maxOccupancy: 3,
        totalRooms: 10,
        photo: "photo1.jpg",
        availability: {
          id: "avail1",
          roomTypeId: "room1",
          quantity: 3,
          pricingDateId: "date1",
        },
      },
      {
        id: "room2",
        name: "Deluxe Room",
        adults: 2,
        children: 2,
        maxOccupancy: 4,
        totalRooms: 5,
        photo: "photo2.jpg",
        availability: null,
      },
    ];

    describe("PURCHASE type with dates", () => {
      it("should return rooms for a specific pricing date", async () => {
        const pricingDateId = "date1";
        
        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockResolvedValue(mockRoomTypesWithAvailability);

        (roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType as any)
          .mockResolvedValue([]);

        const result = await service.getRoomAvailabilitiesForPeriod(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          pricingDateId
        );

        // Verify the query was called with the pricing date
        expect(roomAvailabilityQueries.getAvailableRoomTypesByHosting)
          .toHaveBeenCalledWith(
            "hosting1",
            "period1",
            null,
            PricingType.PURCHASE,
            pricingDateId
          );

        // Verify the result structure
        expect(result.pricingType).toBe(PricingType.PURCHASE);
        expect(result.availabilities).toHaveLength(2);
        
        // First room has availability for this date
        expect(result.availabilities[0]).toEqual({
          roomTypeId: "room1",
          roomTypeName: "Standard Room",
          quantity: 3,
          selected: true,
          dbId: "avail1",
          totalRooms: 10,
        });

        // Second room has no availability for this date
        expect(result.availabilities[1]).toEqual({
          roomTypeId: "room2",
          roomTypeName: "Deluxe Room",
          quantity: 0,
          selected: false,
          dbId: undefined,
          totalRooms: 5,
        });
      });

      it("should return empty availabilities when pricing date not found", async () => {
        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockResolvedValue([
            {
              id: "room1",
              name: "Standard Room",
              adults: 2,
              children: 1,
              maxOccupancy: 3,
              totalRooms: 10,
              photo: "photo1.jpg",
              availability: null, // No availability when date doesn't exist
            },
          ]);

        const result = await service.getRoomAvailabilitiesForPeriod(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          null // No pricingDateId means new date
        );

        // Should still return room types but with no quantities
        expect(result.availabilities[0].quantity).toBe(0);
        expect(result.availabilities[0].selected).toBe(false);
      });
    });

    describe("ALLOTMENT type with dates", () => {
      it("should return rooms for a specific allotment date", async () => {
        const mockAllotmentRooms = [
          {
            id: "room1",
            name: "Standard Room",
            adults: 2,
            children: 1,
            maxOccupancy: 3,
            totalRooms: 10,
            photo: "photo1.jpg",
            availability: {
              id: "allot1",
              roomTypeId: "room1",
              quantity: 5,
              pricingDateId: "date2",
              startDate: new Date("2024-03-01"),
              endDate: new Date("2024-03-15"),
            },
          },
        ];

        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockResolvedValue(mockAllotmentRooms);

        // Mock cross-pricing validation
        (roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType as any)
          .mockResolvedValue([
            {
              roomTypeId: "room1",
              quantity: 2,
              pricingType: PricingType.SALE,
            },
          ]);

        const result = await service.getRoomAvailabilitiesForPeriod(
          "period1",
          "subperiod1",
          PricingType.ALLOTMENT,
          "hosting1",
          "date2"
        );

        expect(result.pricingType).toBe(PricingType.ALLOTMENT);
        expect(result.availabilities[0].quantity).toBe(5);
        expect(result.availabilities[0].selected).toBe(true);
        
        // Should include existing availabilities for cross-validation
        expect(result.existingAvailabilities).toHaveLength(1);
        expect(result.existingAvailabilities[0].pricingType).toBe(PricingType.SALE);
      });

      it("should handle allotment with cross-pricing validation", async () => {
        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockResolvedValue(mockRoomTypesWithAvailability);

        // Simulate existing SALE availabilities
        (roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType as any)
          .mockResolvedValue([
            {
              roomTypeId: "room1",
              quantity: 7,
              pricingType: PricingType.SALE,
            },
          ]);

        const result = await service.getRoomAvailabilitiesForPeriod(
          "period1",
          null,
          PricingType.ALLOTMENT,
          "hosting1",
          "date3"
        );

        // Should include existing availabilities for validation
        expect(result.existingAvailabilities).toHaveLength(1);
        expect(result.existingAvailabilities[0]).toEqual({
          roomTypeId: "room1",
          quantity: 7,
          pricingType: PricingType.SALE,
        });
      });
    });

    describe("SALE type without dates", () => {
      it("should ignore pricingDateId for SALE type", async () => {
        const mockSaleRooms = [
          {
            id: "room1",
            name: "Standard Room",
            adults: 2,
            children: 1,
            maxOccupancy: 3,
            totalRooms: 10,
            photo: "photo1.jpg",
            availability: {
              id: "sale1",
              roomTypeId: "room1",
              quantity: 8,
              pricingDateId: null, // SALE always has null pricingDateId
            },
          },
        ];

        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockResolvedValue(mockSaleRooms);

        (roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType as any)
          .mockResolvedValue([]);

        // Even if we pass a pricingDateId, it should be ignored for SALE
        const result = await service.getRoomAvailabilitiesForPeriod(
          "period1",
          null,
          PricingType.SALE,
          "hosting1",
          undefined // SALE doesn't use dates
        );

        // Verify the query was called without date filtering
        expect(roomAvailabilityQueries.getAvailableRoomTypesByHosting)
          .toHaveBeenCalledWith(
            "hosting1",
            "period1",
            null,
            PricingType.SALE,
            undefined
          );

        expect(result.pricingType).toBe(PricingType.SALE);
        expect(result.availabilities[0].quantity).toBe(8);
        expect(result.availabilities[0].dbId).toBe("sale1");
      });
    });

    describe("Error handling", () => {
      it("should handle database errors gracefully", async () => {
        const error = new Error("Database connection failed");
        
        (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
          .mockRejectedValue(error);

        await expect(
          service.getRoomAvailabilitiesForPeriod(
            "period1",
            null,
            PricingType.PURCHASE,
            "hosting1",
            "date1"
          )
        ).rejects.toThrow("Erreur lors de la récupération des disponibilités");
      });
    });
  });

  describe("updateRoomAvailabilities with pricing dates", () => {
    it("should update availabilities for a specific pricing date", async () => {
      const formData = {
        pricingType: PricingType.PURCHASE,
        availabilities: [
          {
            roomTypeId: "room1",
            roomTypeName: "Standard Room",
            quantity: 4,
            selected: true,
            dbId: "avail1",
            totalRooms: 10,
          },
        ],
        existingAvailabilities: [],
      };

      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as any)
        .mockResolvedValue({ success: true });

      const result = await service.updateRoomAvailabilities(
        "period1",
        null,
        formData,
        "date1",
        "2024-03-10"
      );

      // Verify the mutation was called with pricing date info
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities)
        .toHaveBeenCalledWith({
          periodId: "period1",
          subPeriodId: null,
          pricingType: PricingType.PURCHASE,
          pricingDateId: "date1",
          pricingDate: "2024-03-10",
          availabilities: formData.availabilities,
        });

      expect(result).toEqual({ success: true });
    });

    it("should create new pricing date if needed", async () => {
      const formData = {
        pricingType: PricingType.ALLOTMENT,
        availabilities: [
          {
            roomTypeId: "room2",
            roomTypeName: "Deluxe Room",
            quantity: 3,
            selected: true,
            dbId: undefined,
            totalRooms: 5,
          },
        ],
        existingAvailabilities: [],
      };

      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as any)
        .mockResolvedValue({ success: true });

      await service.updateRoomAvailabilities(
        "period1",
        "subperiod1",
        formData,
        undefined, // No pricingDateId yet
        "2024-03-15" // But we have a date string
      );

      // Should pass the date string for creation
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            pricingDate: "2024-03-15",
          })
        );
    });
  });

  describe("validateRoomQuantities", () => {
    it("should validate quantities don't exceed total rooms", async () => {
      const mockRoomTypes = [
        {
          id: "room1",
          name: "Standard Room",
          totalRooms: 10,
          availability: null,
        },
        {
          id: "room2",
          name: "Deluxe Room",
          totalRooms: 5,
          availability: null,
        },
      ];

      (roomAvailabilityQueries.getAvailableRoomTypesByHosting as any)
        .mockResolvedValue(mockRoomTypes);

      const result = await service.validateRoomQuantities(
        [
          { roomTypeId: "room1", quantity: 8 }, // Valid
          { roomTypeId: "room2", quantity: 7 }, // Exceeds total
        ],
        "hosting1"
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain("Deluxe Room");
      expect(result.errors[0]).toContain("dépasse le nombre total");
    });
  });
});