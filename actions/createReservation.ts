"use server";

import { z } from "zod";
import { reservationService } from "@/services/reservation/reservation.service";
import { logger } from "@/utils/logger";
import { validateSession } from "@/lib/lucia";
import {
  ReservationFormData,
  ReservationFormSchema,
} from "@/types/reservation";

export async function createReservation(formData: ReservationFormData) {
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

    const reservation = await reservationService.createReservation({
      tripId: validatedData.tripId!,
      clientId: validatedData.clientId,
      temporaryClient: validatedData.temporaryClient
        ? {
            firstName: validatedData.temporaryClient.firstName!,
            lastName: validatedData.temporaryClient.lastName!,
            email: validatedData.temporaryClient.email,
            phone: validatedData.temporaryClient.phone,
          }
        : undefined,
      organizationId,
    });

    return {
      success: true,
      data: reservation,
    };
  } catch (error) {
    logger({
      message: "Failed to create reservation",
      context: error,
    }).error();
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Erreur lors de la création de la réservation",
    };
  }
}

export async function searchClients(search: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const clients = await reservationService.searchClients(
      organizationId,
      search
    );

    return {
      success: true,
      data: clients,
    };
  } catch (error) {
    logger({
      message: "Failed to search clients",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la recherche de clients",
    };
  }
}

export async function searchTrips(search: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const trips = await reservationService.searchTrips(organizationId, search);

    return {
      success: true,
      data: trips,
    };
  } catch (error) {
    logger({
      message: "Failed to search trips",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la recherche de voyages",
    };
  }
}
