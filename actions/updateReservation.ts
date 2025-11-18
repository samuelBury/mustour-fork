"use server";

import { reservationService } from "@/services/reservation/reservation.service";
import * as roomBookingService from "@/services/reservation/roomBooking.service";
import { logger } from "@/utils/logger";
import { validateSession } from "@/lib/lucia";
import {
  ReservationFormData,
  ReservationFormSchema,
} from "@/types/reservation";
import { HotelSelectionDataWithId } from "@/types/reservation/hotelSelection";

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

    // Sync room bookings if hotel selections are present
    if (validatedData.hotelSelections) {
      try {
        await roomBookingService.syncRoomBookings(
          id,
          validatedData.hotelSelections as HotelSelectionDataWithId[]
        );
      } catch (error) {
        logger({
          message: "Failed to sync room bookings",
          context: { reservationId: id, error },
        }).error();
        // Don't fail the whole reservation update if room bookings fail
      }
    }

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
