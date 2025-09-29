"use server";

import { tripLinkingService } from "@/services/trip/tripLinking.service";
import { revalidatePath } from "next/cache";
import { logger } from "@/utils/logger";

export async function getHostingTrips(hostingId: string) {
  try {
    const result = await tripLinkingService.getHostingTrips(hostingId);
    return result;
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des voyages de l'hébergement",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la récupération des voyages",
      data: [],
    };
  }
}

export async function unlinkHostingFromTrip(tripAccommodationId: string) {
  try {
    const result = await tripLinkingService.unlinkHostingFromTrip(tripAccommodationId);

    if (result.success) {
      revalidatePath("/dashboard/hebergement");
      revalidatePath("/dashboard/trips");
    }

    return result;
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression de l'association hébergement-voyage",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la suppression de l'association",
    };
  }
}

export async function linkHostingToTrip(hostingId: string, tripId: string) {
  try {
    const result = await tripLinkingService.updateOrCreateHostingLink({
      hostingId,
      tripId,
    });

    if (result.success) {
      revalidatePath("/dashboard/hebergement");
      revalidatePath("/dashboard/trips");
      revalidatePath(`/dashboard/trip/${tripId}`);
    }

    return result;
  } catch (error) {
    logger({
      message: "Erreur lors de l'association hébergement-voyage",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de l'association",
    };
  }
}