"use server";

import { flightService } from "@/lib/services/flightServices";
import { documentService } from "@/lib/services/documentService";
import { tripLinkingService } from "@/services/trip/tripLinking.service";
import { revalidatePath } from "next/cache";
import { logger } from "@/utils/logger";
import type { FlightFormData, FlightRawData } from "@/types/flight";
import { TransportMode } from "@prisma/client";

export interface CreateFlightResponse {
  success: boolean;
  error?: string;
  flightId?: string;
}

export interface FlightResponse {
  success: boolean;
  error?: string;
  flight?: FlightFormData;
}

export async function createFlight(
  data: FlightFormData,
  tripId?: string,
  direction?: string
): Promise<CreateFlightResponse> {
  try {
    // Création du vol via le service dédié
    const flight = await flightService.createFlight(data);

    // Gestion asynchrone des documents uploadés
    if (data.documents?.length) {
      await documentService.uploadDocuments(data.documents, flight.id);
    }

    // Si un tripId est fourni, lier automatiquement le vol au trip
    if (tripId && typeof tripId === "string") {
      const linkResult = await tripLinkingService.linkFlightToTrip({
        flightId: flight.id,
        tripId,
        direction:
          direction && typeof direction === "string" ? direction : "aller",
      });

      if (!linkResult.success) {
        logger({
          message: "Failed to link flight to trip",
          context: {
            flightId: flight.id,
            tripId,
            error: linkResult.error,
          },
        }).error();
      }

      revalidatePath(`/dashboard/trip/${tripId}`);
    }

    revalidatePath("/dashboard/flight");

    return {
      success: true,
      flightId: flight.id,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la création du vol",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la création du vol",
    };
  }
}

export async function getFlightsByOrganization(
  skip: number,
  take: number,
  transportMode: TransportMode
) {
  try {
    return await flightService.getFlightsByOrganization(
      skip,
      take,
      transportMode
    );
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des vols",
      context: error,
    }).error();
    return [];
  }
}

export async function getFlightById(
  id: string,
  transportMode: TransportMode
): Promise<FlightRawData | null> {
  try {
    return await flightService.getFlightById(id, transportMode);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération du vol",
      context: error,
    }).error();
    return null;
  }
}

export async function updateFlight(
  id: string,
  data: FlightFormData,
  documentsToDelete: string[]
): Promise<FlightResponse> {
  try {
    // Mise à jour principale via le service métier
    const updatedFlight = await flightService.updateFlight(id, data);
    const transportMode = (data.transportMode || 'FLIGHT').toUpperCase() as TransportMode;
    // Gestion de l'association avec le trip si fourni
    if (data.tripId && typeof data.tripId === "string") {
      const linkResult = await tripLinkingService.updateOrCreateFlightLink({
        flightId: id,
        tripId: data.tripId,
        direction: data.direction || "aller",
      });

      if (!linkResult.success) {
        logger({
          message: "Failed to update/create flight-trip link",
          context: {
            flightId: id,
            tripId: data.tripId,
            error: linkResult,
          },
        }).error();
      }
    }

    // Gestion des documents à supprimer
    if (documentsToDelete.length > 0) {
      await documentService.deleteDocuments(documentsToDelete);
    }
    // Gestion des documents à ajouter
    if (data.documents?.length) {
      await documentService.uploadDocuments(data.documents, id);
    }

    revalidatePath("/dashboard/flight");
    revalidatePath(`/dashboard/flight/${id}`);

    const flight = await flightService.getFlightById(id, transportMode);
    if (!flight) {
      return {
        success: false,
        error: "Impossible de récupérer le vol après mise à jour",
      };
    }
    return {
      success: true,
      flight,
    };
  } catch (error) {
    console.log("error", JSON.stringify(error, null, 2));
    logger({
      message: "Erreur lors de la mise à jour du vol",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la mise à jour du vol",
    };
  }
}

export async function getFlightTrips(flightId: string) {
  "use server";

  try {
    const result = await tripLinkingService.getFlightTrips(flightId);
    return result;
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des voyages du vol",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la récupération des voyages",
      data: [],
    };
  }
}

export async function unlinkFlightFromTrip(tripFlightId: string) {
  "use server";

  try {
    const result = await tripLinkingService.unlinkFlightFromTrip(tripFlightId);

    if (result.success) {
      revalidatePath("/dashboard/flight");
      revalidatePath("/dashboard/trips");
    }

    return result;
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression de l'association vol-voyage",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la suppression de l'association",
    };
  }
}

export async function updateFlightSeats(
  flightId: string,
  data: {
    seatPurchases: FlightFormData["seatPurchases"];
    transportAgencySeats: FlightFormData["transportAgencySeats"];
    transportAgencySeatsAllotment?: FlightFormData["transportAgencySeatsAllotment"];
    allotmentAgencies?: FlightFormData["allotmentAgencies"];
  }
): Promise<FlightResponse> {
  try {
    const updatedFlight = await flightService.updateFlightSeatsOnly(
      flightId,
      data
    );

    if (!updatedFlight) {
      return {
        success: false,
        error: "Impossible de récupérer le vol après mise à jour",
      };
    }

    revalidatePath("/dashboard/flight");
    revalidatePath(`/dashboard/flight/${flightId}`);

    return {
      success: true,
      flight: updatedFlight,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la mise à jour des sièges",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la mise à jour des sièges",
    };
  }
}
