"use server";

import { reservationService } from "@/services/reservation/reservation.service";
import * as roomBookingService from "@/services/reservation/roomBooking.service";
import { logger } from "@/utils/logger";
import { validateSession } from "@/lib/lucia";
import { ReservationStatus as PrismaReservationStatus } from "@prisma/client";

export async function getReservations(filters?: {
  status?: PrismaReservationStatus;
  tripId?: string;
  clientId?: string;
}) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const reservations = await reservationService.getReservations(
      organizationId,
      filters
    );

    return {
      success: true,
      data: reservations,
    };
  } catch (error) {
    logger({
      message: "Failed to get reservations",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération des réservations",
    };
  }
}

export async function getReservationById(id: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const reservation = await reservationService.getReservationById(
      id,
      organizationId
    );

    return {
      success: true,
      data: reservation,
    };
  } catch (error) {
    logger({
      message: "Failed to get reservation by id",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération de la réservation",
    };
  }
}

export async function updateReservationStatus(
  id: string,
  status: PrismaReservationStatus
) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const reservation = await reservationService.updateReservationStatus(
      id,
      status,
      organizationId
    );

    return {
      success: true,
      data: reservation,
    };
  } catch (error) {
    logger({
      message: "Failed to update reservation status",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la mise à jour du statut",
    };
  }
}

export async function deleteReservation(id: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    await reservationService.deleteReservation(id, organizationId);

    return {
      success: true,
      data: null,
    };
  } catch (error) {
    logger({
      message: "Failed to delete reservation",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la suppression de la réservation",
    };
  }
}

export async function loadHotelSelections(reservationId: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const selections = await roomBookingService.loadHotelSelections(
      reservationId
    );

    return {
      success: true,
      data: selections,
    };
  } catch (error) {
    logger({
      message: "Failed to load hotel selections",
      context: { reservationId, error },
    }).error();
    return {
      success: false,
      error: "Erreur lors du chargement des sélections d'hôtels",
    };
  }
}
