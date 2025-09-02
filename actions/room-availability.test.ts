import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import { PricingType } from "@prisma/client";
import {
  getRoomAvailabilities,
  updateRoomAvailabilities,
  checkRoomAvailabilityExists,
  getRoomAvailabilitiesByType,
} from "./room-availability";
import * as RoomAvailabilityServiceModule from "@/services/room-availability/room-availability.service";

// Mock the service module
jest.mock("@/services/room-availability/room-availability.service");
jest.mock("@/lib/database/db");
jest.mock("@/utils/logger", () => ({
  logger: jest.fn(() => ({
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  })),
}));

// Import after mocks are set up
import { db } from "@/lib/database/db";

const mockRoomAvailabilityService = 
  RoomAvailabilityServiceModule.roomAvailabilityService as any;

describe("Room Availability Actions with Pricing Dates", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getRoomAvailabilities", () => {
    const mockAvailabilityData = {
      pricingType: PricingType.PURCHASE,
      availabilities: [
        {
          roomTypeId: "room1",
          roomTypeName: "Standard Room",
          quantity: 3,
          selected: true,
          dbId: "avail1",
          totalRooms: 10,
        },
      ],
      existingAvailabilities: [],
    };

    describe("PURCHASE type with date", () => {
      it("should find existing pricing date and use its ID", async () => {
        const existingPricingDate = {
          id: "date1",
          date: new Date("2024-03-10"),
          pricingType: PricingType.PURCHASE,
          periodId: "period1",
          subPeriodId: null,
        };

        const mockFindFirst = jest.fn().mockResolvedValue(existingPricingDate);
        (db as any).pricingDate = { findFirst: mockFindFirst };
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockResolvedValue(mockAvailabilityData);

        const result = await getRoomAvailabilities(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          "2024-03-10"
        );

        // Verify it searched for the pricing date
        expect((db as any).pricingDate.findFirst).toHaveBeenCalledWith({
          where: {
            date: new Date("2024-03-10"),
            pricingType: PricingType.PURCHASE,
            periodId: "period1",
            subPeriodId: null,
          },
        });

        // Verify it called the service with the found pricingDateId
        expect(
          mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod
        ).toHaveBeenCalledWith(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          "date1" // The found pricingDateId
        );

        expect(result).toEqual(mockAvailabilityData);
      });

      it("should handle new date (no existing pricingDate)", async () => {
        const mockFindFirst = jest.fn().mockResolvedValue(null);
        (db as any).pricingDate = { findFirst: mockFindFirst };
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockResolvedValue(mockAvailabilityData);

        const result = await getRoomAvailabilities(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          "2024-03-15"
        );

        // Verify it searched for the pricing date
        expect((db as any).pricingDate.findFirst).toHaveBeenCalledWith({
          where: {
            date: new Date("2024-03-15"),
            pricingType: PricingType.PURCHASE,
            periodId: "period1",
            subPeriodId: null,
          },
        });

        // Should pass null as pricingDateId when date doesn't exist
        expect(
          mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod
        ).toHaveBeenCalledWith(
          "period1",
          null,
          PricingType.PURCHASE,
          "hosting1",
          null
        );

        expect(result).toEqual(mockAvailabilityData);
      });
    });

    describe("ALLOTMENT type with date", () => {
      it("should handle allotment with subperiod and date", async () => {
        const allotmentPricingDate = {
          id: "allot-date1",
          date: new Date("2024-03-20"),
          pricingType: PricingType.ALLOTMENT,
          periodId: "period1",
          subPeriodId: "subperiod1",
        };

        const mockFindFirst = jest.fn().mockResolvedValue(allotmentPricingDate);
        (db as any).pricingDate = { findFirst: mockFindFirst };
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockResolvedValue({
            ...mockAvailabilityData,
            pricingType: PricingType.ALLOTMENT,
          });

        const result = await getRoomAvailabilities(
          "period1",
          "subperiod1",
          PricingType.ALLOTMENT,
          "hosting1",
          "2024-03-20"
        );

        expect((db as any).pricingDate.findFirst).toHaveBeenCalledWith({
          where: {
            date: new Date("2024-03-20"),
            pricingType: PricingType.ALLOTMENT,
            periodId: "period1",
            subPeriodId: "subperiod1",
          },
        });

        expect(
          mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod
        ).toHaveBeenCalledWith(
          "period1",
          "subperiod1",
          PricingType.ALLOTMENT,
          "hosting1",
          "allot-date1"
        );

        expect(result).toEqual({
          ...mockAvailabilityData,
          pricingType: PricingType.ALLOTMENT,
        });
      });
    });

    describe("SALE type without date", () => {
      it("should not look for pricing date for SALE type", async () => {
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockResolvedValue({
            ...mockAvailabilityData,
            pricingType: PricingType.SALE,
          });

        const result = await getRoomAvailabilities(
          "period1",
          null,
          PricingType.SALE,
          "hosting1",
          null // No date for SALE
        );

        // Should NOT search for pricing date
        expect((db as any).pricingDate?.findFirst).not.toHaveBeenCalled();

        // Should pass undefined as pricingDateId for SALE
        expect(
          mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod
        ).toHaveBeenCalledWith(
          "period1",
          null,
          PricingType.SALE,
          "hosting1",
          null
        );

        expect(result).toEqual({
          ...mockAvailabilityData,
          pricingType: PricingType.SALE,
        });
      });

      it("should ignore date even if provided for SALE", async () => {
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockResolvedValue({
            ...mockAvailabilityData,
            pricingType: PricingType.SALE,
          });

        // Even with a date provided, SALE should ignore it
        const result = await getRoomAvailabilities(
          "period1",
          null,
          PricingType.SALE,
          "hosting1",
          "2024-03-10" // Date provided but should be ignored
        );

        // Should NOT search for pricing date
        expect((db as any).pricingDate?.findFirst).not.toHaveBeenCalled();

        expect(result).toEqual({
          ...mockAvailabilityData,
          pricingType: PricingType.SALE,
        });
      });
    });

    describe("Error handling", () => {
      it("should handle database errors when finding pricing date", async () => {
        const error = new Error("Database error");
        const mockFindFirst = jest.fn().mockRejectedValue(error);
        (db as any).pricingDate = { findFirst: mockFindFirst };

        await expect(
          getRoomAvailabilities(
            "period1",
            null,
            PricingType.PURCHASE,
            "hosting1",
            "2024-03-10"
          )
        ).rejects.toThrow(error);
      });

      it("should handle service errors", async () => {
        const error = new Error("Service error");
        const mockFindFirst = jest.fn().mockResolvedValue(null);
        (db as any).pricingDate = { findFirst: mockFindFirst };
        mockRoomAvailabilityService.getRoomAvailabilitiesForPeriod = jest
          .fn()
          .mockRejectedValue(error);

        await expect(
          getRoomAvailabilities(
            "period1",
            null,
            PricingType.PURCHASE,
            "hosting1",
            "2024-03-10"
          )
        ).rejects.toThrow(error);
      });
    });
  });

  describe("updateRoomAvailabilities", () => {
    const mockFormData = {
      pricingType: PricingType.PURCHASE,
      availabilities: [
        {
          roomTypeId: "room1",
          roomTypeName: "Standard Room",
          quantity: 5,
          selected: true,
          dbId: undefined,
          totalRooms: 10,
        },
      ],
      existingAvailabilities: [],
    };

    it("should update availabilities with pricing date", async () => {
      mockRoomAvailabilityService.updateRoomAvailabilities = jest
        .fn()
        .mockResolvedValue({ success: true });

      const result = await updateRoomAvailabilities(
        "period1",
        null,
        mockFormData,
        "date1",
        "2024-03-10"
      );

      expect(
        mockRoomAvailabilityService.updateRoomAvailabilities
      ).toHaveBeenCalledWith(
        "period1",
        null,
        mockFormData,
        "date1",
        "2024-03-10"
      );

      expect(result).toEqual({
        success: true,
        message: "Disponibilités mises à jour avec succès",
      });
    });

    it("should handle update errors", async () => {
      const error = new Error("Update failed");
      mockRoomAvailabilityService.updateRoomAvailabilities = jest
        .fn()
        .mockRejectedValue(error);

      const result = await updateRoomAvailabilities(
        "period1",
        null,
        mockFormData,
        "date1",
        "2024-03-10"
      );

      expect(result).toEqual({
        success: false,
        message: "Update failed",
      });
    });
  });

  describe("checkRoomAvailabilityExists", () => {
    it("should check availability for PURCHASE type", async () => {
      mockRoomAvailabilityService.checkAvailabilityExists = jest
        .fn()
        .mockResolvedValue(true);

      const result = await checkRoomAvailabilityExists(
        "period1",
        null,
        PricingType.PURCHASE
      );

      expect(
        mockRoomAvailabilityService.checkAvailabilityExists
      ).toHaveBeenCalledWith("period1", null, PricingType.PURCHASE);

      expect(result).toBe(true);
    });

    it("should return false on error", async () => {
      mockRoomAvailabilityService.checkAvailabilityExists = jest
        .fn()
        .mockRejectedValue(new Error("Check failed"));

      const result = await checkRoomAvailabilityExists(
        "period1",
        null,
        PricingType.PURCHASE
      );

      expect(result).toBe(false);
    });
  });

  describe("getRoomAvailabilitiesByType", () => {
    it("should get availabilities for multiple pricing types", async () => {
      const mockAvailabilities = [
        {
          id: "avail1",
          roomTypeId: "room1",
          quantity: 3,
          pricingType: PricingType.SALE,
          pricingDateId: null,
        },
        {
          id: "avail2",
          roomTypeId: "room2",
          quantity: 5,
          pricingType: PricingType.ALLOTMENT,
          pricingDateId: "date1",
        },
      ];

      mockRoomAvailabilityService.getRoomAvailabilitiesByPeriodAndType = jest
        .fn()
        .mockResolvedValue(mockAvailabilities);

      const result = await getRoomAvailabilitiesByType("period1", null, [
        PricingType.SALE,
        PricingType.ALLOTMENT,
      ]);

      expect(
        mockRoomAvailabilityService.getRoomAvailabilitiesByPeriodAndType
      ).toHaveBeenCalledWith("period1", null, [
        PricingType.SALE,
        PricingType.ALLOTMENT,
      ]);

      expect(result).toEqual(mockAvailabilities);
    });

    it("should handle errors", async () => {
      const error = new Error("Fetch failed");
      mockRoomAvailabilityService.getRoomAvailabilitiesByPeriodAndType = jest
        .fn()
        .mockRejectedValue(error);

      await expect(
        getRoomAvailabilitiesByType("period1", null, [PricingType.PURCHASE])
      ).rejects.toThrow(error);
    });
  });
});