"use server";

import { TripService } from "@/services/trip/trip.service";
import {
  TripFormSchema,
  TripFormDataWithPhoto,
  OrganigrammeSection,
  ProductType,
} from "@/types/trip";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";

export async function createTrip(data: TripFormDataWithPhoto) {
  try {
    // Valider les données de base (sans la photo)
    const { photoFile, photoToRemove, ...baseData } = data;
    const validatedData = TripFormSchema.parse(baseData);
    // Créer le voyage avec la photo
    const tripService = new TripService();

    const result = await tripService.createTrip({
      ...validatedData,
      photoFile,
      photoToRemove,
    });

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

export async function updateTrip(id: string, data: TripFormDataWithPhoto) {
  try {
    // Valider les données de base (sans la photo et les documents à supprimer)
    const { photoFile, photoToRemove, documentsToDelete, ...baseData } = data;
    const validatedData = TripFormSchema.parse(baseData);
    // Mise à jour du voyage avec la photo et les documents
    const tripService = new TripService();
    const result = await tripService.updateTrip(id, {
      ...validatedData,
      photoFile,
      photoToRemove,
      documentsToDelete,
    });

    const trip = await tripService.getTripById(id);

    // Revalider le chemin pour mettre à jour les données
    revalidatePath(`/dashboard/trip/${id}`);
    revalidatePath("/dashboard/trips");

    return { success: true, data: trip };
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

// Create a temporary product
export async function createTemporaryProduct(data: {
  tripId: string;
  section: OrganigrammeSection;
  searchData: Record<string, string | number | boolean>;
  direction?: "aller" | "retour";
  order?: number;
}) {
  try {
    const tripService = new TripService();
    const result = await tripService.createTemporaryProduct(
      data.tripId,
      data.section,
      data.searchData,
      data.direction,
      data.order
    );

    // Revalidate the trip page to show the new temporary product
    revalidatePath(`/dashboard/trip/${data.tripId}`);

    return { success: true, data: result };
  } catch (error) {
    logger({
      message: "Erreur lors de la création du produit temporaire",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}

// Finalize temporary product (convert to real product)
export async function finalizeTemporaryProduct(data: {
  tripId: string;
  tempProductId: string;
  realProductId: string;
  productType: ProductType;
}) {
  try {
    const tripService = new TripService();
    await tripService.finalizeTemporaryProduct(
      data.tripId,
      data.tempProductId,
      data.realProductId,
      data.productType
    );

    // Revalidate the trip page to reflect changes
    revalidatePath(`/dashboard/trip/${data.tripId}`);

    return { success: true };
  } catch (error) {
    logger({
      message: "Erreur lors de la finalisation du produit temporaire",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}

// Delete a temporary product
export async function deleteTemporaryProduct(data: {
  tripId: string;
  tempProductId: string;
}) {
  try {
    const tripService = new TripService();
    await tripService.deleteTemporaryProduct(data.tripId, data.tempProductId);

    // Revalidate the trip page to reflect changes
    revalidatePath(`/dashboard/trip/${data.tripId}`);

    return { success: true };
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression du produit temporaire",
      context: error,
    }).error();
    return {
      success: false,
      error: error instanceof Error ? error.message : "Une erreur est survenue",
    };
  }
}
