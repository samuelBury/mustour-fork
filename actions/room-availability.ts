"use server";

import { roomAvailabilityService } from "@/services/room-availability/room-availability.service";
import { RoomAvailabilityFormData } from "@/types/hosting";
import { PricingType } from "@prisma/client";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";

export async function getRoomAvailabilities(
  periodId: string | null,
  subPeriodId: string | null,
  pricingType: PricingType,
  hostingId: string,
  pricingDate?: string | null // Changé de pricingDateId à pricingDate (ISO string)
) {
  try {
    // Si on a une date, trouver ou créer le pricingDateId correspondant
    let pricingDateId: string | null = null;

    if (pricingDate && pricingType !== PricingType.SALE) {
      const date = new Date(pricingDate);
      const existingPricingDate = await db.pricingDate.findFirst({
        where: {
          date,
          pricingType,
          periodId: periodId || null,
          subPeriodId: subPeriodId || null,
        },
      });

      pricingDateId = existingPricingDate?.id || null;
    }

    return roomAvailabilityService.getRoomAvailabilitiesForPeriod(
      periodId,
      subPeriodId,
      pricingType,
      hostingId,
      pricingDateId
    );
  } catch (error) {
    logger({
      message: "Error in getRoomAvailabilities action",
      context: {
        periodId,
        subPeriodId,
        pricingType,
        hostingId,
        error,
      },
    }).error();
    throw error;
  }
}

export async function updateRoomAvailabilities(
  periodId: string | null,
  subPeriodId: string | null,
  formData: RoomAvailabilityFormData,
  pricingDateId?: string,
  pricingDate?: string
) {
  try {
    await roomAvailabilityService.updateRoomAvailabilities(
      periodId,
      subPeriodId,
      formData,
      pricingDateId,
      pricingDate
    );

    return {
      success: true,
      message: "Disponibilités mises à jour avec succès",
    };
  } catch (error) {
    logger({
      message: "Error in updateRoomAvailabilities action",
      context: {
        periodId,
        subPeriodId,
        error,
      },
    }).error();
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Erreur lors de la mise à jour",
    };
  }
}

export async function checkRoomAvailabilityExists(
  periodId: string | null,
  subPeriodId: string | null,
  pricingType: PricingType
) {
  try {
    return await roomAvailabilityService.checkAvailabilityExists(
      periodId,
      subPeriodId,
      pricingType
    );
  } catch (error) {
    logger({
      message: "Error in checkRoomAvailabilityExists action",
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

export async function getRoomAvailabilitiesByType(
  periodId: string | null,
  subPeriodId: string | null,
  pricingTypes: PricingType[],
  pricingDate?: string
) {
  try {
    return await roomAvailabilityService.getRoomAvailabilitiesByPeriodAndType(
      periodId,
      subPeriodId,
      pricingTypes,
      pricingDate
    );
  } catch (error) {
    logger({
      message: "Error in getRoomAvailabilitiesByType action",
      context: {
        periodId,
        subPeriodId,
        pricingTypes,
        error,
      },
    }).error();
    throw error;
  }
}
