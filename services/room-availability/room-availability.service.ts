import { PricingType } from "@prisma/client";
import {
  roomAvailabilityFormSchema,
  RoomAvailabilityFormData,
} from "@/types/hosting";
import * as roomAvailabilityQueries from "@/repository/room-availability/queries";
import * as roomAvailabilityMutations from "@/repository/room-availability/mutations";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";

export class RoomAvailabilityService {
  async getRoomAvailabilitiesForPeriod(
    periodId: string | null,
    subPeriodId: string | null,
    pricingType: PricingType,
    hostingId: string,
    pricingDateId?: string | null
  ): Promise<RoomAvailabilityFormData> {
    try {
      // Get room types for this hosting
      const roomTypes =
        await roomAvailabilityQueries.getAvailableRoomTypesByHosting(
          hostingId,
          periodId,
          subPeriodId,
          pricingType,
          pricingDateId
        );

      // Get existing availabilities for cross-pricing validation (all pricing types)
      let existingAvailabilities: Array<{
        roomTypeId: string;
        quantity: number;
        pricingType: PricingType;
      }> = [];

      if (
        pricingType === PricingType.SALE ||
        pricingType === PricingType.ALLOTMENT ||
        pricingType === PricingType.PURCHASE
      ) {
        const crossPricingTypes = [
          PricingType.PURCHASE,
          PricingType.SALE,
          PricingType.ALLOTMENT,
        ];
        const crossAvailabilities =
          await roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType(
            periodId,
            subPeriodId,
            crossPricingTypes
          );

        existingAvailabilities = crossAvailabilities.map((av) => ({
          roomTypeId: av.roomTypeId,
          quantity: av.quantity,
          pricingType: av.pricingType,
        }));
      }

      const availabilities = roomTypes.map((roomType) => ({
        roomTypeId: roomType.id,
        roomTypeName: roomType.name || "",
        quantity: roomType.availability?.quantity || 0,
        selected: !!roomType.availability,
        dbId: roomType.availability?.id,
        totalRooms: roomType.totalRooms || 0,
      }));

      return {
        pricingType,
        availabilities,
        existingAvailabilities,
      };
    } catch (error) {
      logger({
        message: "Error getting room availabilities",
        context: {
          periodId,
          subPeriodId,
          pricingType,
          error,
        },
      }).error();
      throw new Error("Erreur lors de la récupération des disponibilités");
    }
  }

  async updateRoomAvailabilities(
    periodId: string | null,
    subPeriodId: string | null,
    formData: RoomAvailabilityFormData,
    pricingDateId?: string,
    pricingDate?: string
  ) {
    try {
      // Validate input
      const validatedData = roomAvailabilityFormSchema.parse(formData);

      // Bulk update availabilities
      const result =
        await roomAvailabilityMutations.bulkUpdateRoomAvailabilities({
          periodId,
          subPeriodId,
          pricingType: validatedData.pricingType,
          pricingDateId,
          pricingDate,
          availabilities: validatedData.availabilities.map((availability) => ({
            roomTypeId: availability.roomTypeId,
            roomTypeName: availability.roomTypeName,
            quantity: availability.quantity,
            selected: availability.selected,
            dbId: availability.dbId,
            totalRooms: availability.totalRooms,
          })),
        });

      return result;
    } catch (error) {
      logger({
        message: "Error updating room availabilities",
        context: {
          periodId,
          subPeriodId,
          formData,
          error,
        },
      }).error();
      throw new Error("Erreur lors de la mise à jour des disponibilités");
    }
  }

  async checkAvailabilityExists(
    periodId: string | null,
    subPeriodId: string | null,
    pricingType: PricingType
  ): Promise<boolean> {
    try {
      return await roomAvailabilityQueries.checkRoomAvailabilityExists(
        periodId,
        subPeriodId,
        pricingType
      );
    } catch (error) {
      logger({
        message: "Error checking availability existence",
        context: {
          periodId,
          subPeriodId,
          pricingType,
          error,
        },
      }).error();
      return false;
    }
  }

  async getRoomAvailabilitiesByPeriodAndType(
    periodId: string | null,
    subPeriodId: string | null,
    pricingTypes: PricingType[],
    pricingDate: string | null
  ) {
    const pricingDateId = await db.pricingDate.findFirst({
      where: {
        ...(pricingDate &&
          !isNaN(new Date(pricingDate).getTime()) && {
            date: new Date(pricingDate),
          }),
        pricingType: { in: pricingTypes },
        periodId,
        subPeriodId,
      },
    });

    try {
      return roomAvailabilityQueries.getRoomAvailabilitiesByPeriodAndType(
        periodId,
        subPeriodId,
        pricingTypes,
        pricingDateId?.id || null
      );
    } catch (error) {
      logger({
        message: "Error getting room availabilities by period and type",
        context: {
          periodId,
          subPeriodId,
          pricingTypes,
          error,
        },
      }).error();
      throw new Error("Erreur lors de la récupération des disponibilités");
    }
  }

  async validateRoomQuantities(
    availabilities: Array<{ roomTypeId: string; quantity: number }>,
    hostingId: string
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Get room types to validate against total rooms
    const roomTypes =
      await roomAvailabilityQueries.getAvailableRoomTypesByHosting(
        hostingId,
        null,
        null,
        PricingType.SALE // Just to get room types, pricing type doesn't matter here
      );

    for (const availability of availabilities) {
      const roomType = roomTypes.find(
        (rt) => rt.id === availability.roomTypeId
      );

      if (!roomType) {
        errors.push(`Type de chambre introuvable`);
        continue;
      }

      if (roomType.totalRooms && availability.quantity > roomType.totalRooms) {
        errors.push(
          `La quantité pour ${
            roomType.name || "la chambre"
          } dépasse le nombre total de chambres (${roomType.totalRooms})`
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export const roomAvailabilityService = new RoomAvailabilityService();
