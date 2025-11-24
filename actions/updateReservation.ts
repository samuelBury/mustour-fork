"use server";

import { reservationService } from "@/services/reservation/reservation.service";
import { logger } from "@/utils/logger";
import { validateSession } from "@/lib/lucia";
import {
  ReservationFormData,
  ReservationFormSchema,
} from "@/types/reservation";

export async function updateReservation(
  id: string,
  formData: ReservationFormData
) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;

    const validatedData = ReservationFormSchema.parse(formData);

    if (!validatedData.clientId && !validatedData.temporaryClient) {
      return {
        success: false,
        error: "Un client doit être sélectionné ou créé",
      };
    }

    const reservation = await reservationService.updateReservation(id, {
      ...validatedData,
      organizationId,
    });

    return {
      success: true,
      data: reservation,
    };
  } catch (error) {
    logger({
      message: "Failed to update reservation",
      context: error,
    }).error();
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Erreur lors de la mise à jour de la réservation",
    };
  }
}
