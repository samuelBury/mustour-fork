import { PricingType } from "@prisma/client";
import { roomAvailabilityService } from "../room-availability.service";
import * as roomAvailabilityMutations from "@/repository/room-availability/mutations";

// Mock du repository
jest.mock("@/repository/room-availability/mutations");
jest.mock("@/repository/room-availability/queries");
jest.mock("@/utils/logger", () => ({
  logger: jest.fn(() => ({
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  })),
}));

describe("Room Availability with Pricing Dates", () => {
  const mockPeriodId = "period-123";
  const mockSubPeriodId = "subperiod-456";
  const mockHostingId = "hosting-789";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("updateRoomAvailabilities with pricing dates", () => {
    it("should save availability with pricing date for PURCHASE type", async () => {
      const mockFormData = {
        pricingType: PricingType.PURCHASE,
        availabilities: [
          {
            roomTypeId: "room-1",
            roomTypeName: "Standard Room",
            quantity: 5,
            selected: true,
            totalRooms: 10,
          },
        ],
        existingAvailabilities: [],
      };

      const mockPricingDateId = "date-123";
      const mockPricingDate = "2024-12-25";

      // Mock de la mutation
      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as jest.Mock).mockResolvedValue({
        success: true,
      });

      // Appel de la fonction avec les dates
      const result = await roomAvailabilityService.updateRoomAvailabilities(
        mockPeriodId,
        mockSubPeriodId,
        mockFormData,
        mockPricingDateId,
        mockPricingDate
      );

      // Vérifications
      expect(result).toEqual({ success: true });
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities).toHaveBeenCalledWith({
        periodId: mockPeriodId,
        subPeriodId: mockSubPeriodId,
        pricingType: PricingType.PURCHASE,
        availabilities: mockFormData.availabilities,
        pricingDateId: mockPricingDateId,
        pricingDate: mockPricingDate,
      });
    });

    it("should save availability with pricing date for ALLOTMENT type", async () => {
      const mockFormData = {
        pricingType: PricingType.ALLOTMENT,
        availabilities: [
          {
            roomTypeId: "room-2",
            roomTypeName: "Deluxe Room",
            quantity: 3,
            selected: true,
            totalRooms: 8,
          },
        ],
        existingAvailabilities: [],
      };

      const mockPricingDateId = "allot-date-456";
      const mockPricingDate = "2024-12-26";

      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as jest.Mock).mockResolvedValue({
        success: true,
      });

      const result = await roomAvailabilityService.updateRoomAvailabilities(
        null,
        mockSubPeriodId,
        mockFormData,
        mockPricingDateId,
        mockPricingDate
      );

      expect(result).toEqual({ success: true });
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities).toHaveBeenCalledWith({
        periodId: null,
        subPeriodId: mockSubPeriodId,
        pricingType: PricingType.ALLOTMENT,
        availabilities: mockFormData.availabilities,
        pricingDateId: mockPricingDateId,
        pricingDate: mockPricingDate,
      });
    });

    it("should work without pricing dates for backward compatibility", async () => {
      const mockFormData = {
        pricingType: PricingType.SALE,
        availabilities: [
          {
            roomTypeId: "room-3",
            roomTypeName: "Suite",
            quantity: 2,
            selected: true,
            totalRooms: 5,
          },
        ],
        existingAvailabilities: [],
      };

      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as jest.Mock).mockResolvedValue({
        success: true,
      });

      const result = await roomAvailabilityService.updateRoomAvailabilities(
        mockPeriodId,
        mockSubPeriodId,
        mockFormData
      );

      expect(result).toEqual({ success: true });
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities).toHaveBeenCalledWith({
        periodId: mockPeriodId,
        subPeriodId: mockSubPeriodId,
        pricingType: PricingType.SALE,
        availabilities: mockFormData.availabilities,
        // Pas de pricingDateId ni pricingDate
      });
    });

    it("should handle errors when saving with pricing dates", async () => {
      const mockFormData = {
        pricingType: PricingType.PURCHASE,
        availabilities: [
          {
            roomTypeId: "room-4",
            roomTypeName: "Economy Room",
            quantity: 10,
            selected: true,
            totalRooms: 15,
          },
        ],
        existingAvailabilities: [],
      };

      const mockError = new Error("Database error");
      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as jest.Mock).mockRejectedValue(
        mockError
      );

      await expect(
        roomAvailabilityService.updateRoomAvailabilities(
          mockPeriodId,
          mockSubPeriodId,
          mockFormData,
          "date-error",
          "2024-12-27"
        )
      ).rejects.toThrow("Erreur lors de la mise à jour des disponibilités");
    });
  });

  describe("Pricing date management", () => {
    it("should create or update pricing date when saving availabilities", async () => {
      const mockFormData = {
        pricingType: PricingType.PURCHASE,
        availabilities: [
          {
            roomTypeId: "room-5",
            roomTypeName: "Family Room",
            quantity: 4,
            selected: true,
            totalRooms: 6,
          },
        ],
        existingAvailabilities: [],
      };

      const mockPricingDate = "2024-12-28";

      (roomAvailabilityMutations.bulkUpdateRoomAvailabilities as jest.Mock).mockResolvedValue({
        success: true,
        pricingDateId: "new-date-id",
      });

      const result = await roomAvailabilityService.updateRoomAvailabilities(
        mockPeriodId,
        mockSubPeriodId,
        mockFormData,
        undefined, // Pas d'ID fourni, devrait créer une nouvelle date
        mockPricingDate
      );

      expect((result as { pricingDateId?: string }).pricingDateId).toBeDefined();
      expect(roomAvailabilityMutations.bulkUpdateRoomAvailabilities).toHaveBeenCalledWith(
        expect.objectContaining({
          pricingDate: mockPricingDate,
        })
      );
    });
  });
});