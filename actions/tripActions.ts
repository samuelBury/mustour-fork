"use server";

import { TripService } from "@/services/TripService";
import { TripFormData, TripFormSchema } from "@/types/trip";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";

export async function createTrip(data: TripFormData) {
  try {
    // Valider les données
    const validatedData = TripFormSchema.parse(data);
    // Créer le voyage
    const tripService = new TripService();
    const result = await tripService.createTrip(validatedData);

    // Revalider le chemin pour mettre à jour les données
    revalidatePath("/dashboard/trips");

    return { success: true, data: result };
  } catch (error) {
    logger({
      message: "Erreur lors de la création du voyage",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}

export async function getTrips() {
  try {
    const tripService = new TripService();
    const trips = await tripService.getAllTrips();
    return { success: true, data: trips };
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des voyages",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}

export async function getTripById(id: string) {
  try {
    const tripService = new TripService();
    const result = await tripService.getTripById(id);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger({
      message: `Erreur lors de la récupération du voyage ${id}`,
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}

export async function getTripsByPage(page: number = 1, size: number = 10) {
  try {
    const tripService = new TripService();
    const skip = (page - 1) * size;
    const trips = await tripService.getTripsByPage(skip, size);
    const total = await tripService.getTotalTripsCount();

    return {
      success: true,
      data: {
        trips,
        total,
      },
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des voyages",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
      data: {
        trips: [],
        total: 0,
      },
    };
  }
}

export async function updateTrip(id: string, data: TripFormData) {
  try {
    // Valider les données
    const validatedData = TripFormSchema.parse(data);

    // Mise à jour du voyage
    const tripService = new TripService();
    const result = await tripService.updateTrip(id, validatedData);

    // Revalider le chemin pour mettre à jour les données
    revalidatePath(`/dashboard/trip/${id}`);
    revalidatePath("/dashboard/trips");

    return { success: true, data: result };
  } catch (error) {
    logger({
      message: `Erreur lors de la mise à jour du voyage ${id}`,
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}
