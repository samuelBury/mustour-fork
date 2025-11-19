"use server";

import { autocarService } from "@/lib/services/autocarService";
import { documentService } from "@/lib/services/documentService";
import { tripLinkingService } from "@/services/trip/tripLinking.service";
import { revalidatePath } from "next/cache";
import { logger } from "@/utils/logger";
import type { AutocarFormData, AutocarRawData } from "@/types/autocar";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";

export interface CreateAutocarResponse {
  success: boolean;
  error?: string;
  autocarId?: string;
}

export interface AutocarResponse {
  success: boolean;
  error?: string;
  autocar?: AutocarFormData;
}

export async function createAutocar(
  data: AutocarFormData,
  tripId?: string,
  direction?: string
): Promise<CreateAutocarResponse> {
  try {
    // Création du vol via le service dédié
    const autocar = await autocarService.createAutocar(data);
    // Gestion asynchrone des documents uploadés
    if (data.documents?.length) {
      await documentService.uploadDocuments(
        data.documents,
        autocar.id,
        "autocar"
      );
    }

    // Si un tripId est fourni, lier automatiquement l'autocar au trip
    if (tripId && typeof tripId === "string") {
      const linkResult = await tripLinkingService.linkAutocarToTrip({
        transfertId: autocar.id,
        tripId,
        direction:
          direction && typeof direction === "string" ? direction : "aller",
      });

      if (!linkResult.success) {
        logger({
          message: "Failed to link autocar to trip",
          context: {
            transfertId: autocar.id,
            tripId,
            error: linkResult.error,
          },
        }).error();
      }

      revalidatePath(`/dashboard/trip/${tripId}`);
    }

    revalidatePath("/dashboard/autocar");

    return {
      success: true,
      autocarId: autocar.id,
    };
  } catch (error) {
    handlePrismaError(error);
    return {
      success: false,
      error: "Une erreur est survenue lors de la création de l'autocar",
    };
  }
}

export async function getAutocarsByOrganization(skip: number, take: number) {
  try {
    return await autocarService.getAutocarsByOrganization(skip, take);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des autocars",
      context: error,
    }).error();
    return [];
  }
}

export async function getAutocarById(
  id: string
): Promise<AutocarRawData | null> {
  try {
    return await autocarService.getAutocarById(id);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération de l'autocar",
      context: error,
    }).error();
    return null;
  }
}

export async function updateAutocar(
  id: string,
  data: AutocarFormData,
  documentsToDelete: string[]
): Promise<AutocarResponse> {
  try {
    // Mise à jour principale via le service métier
    await autocarService.updateAutocar(id, data);

    console.log("documents", data.documents);

    // Gestion des documents à supprimer
    if (documentsToDelete.length > 0) {
      await documentService.deleteDocuments(documentsToDelete);
    }
    // Gestion des documents à ajouter
    if (data.documents?.length) {
      await documentService.uploadDocuments(data.documents, id, "autocar");
    }

    revalidatePath("/dashboard/autocar");
    revalidatePath(`/dashboard/autocar/${id}`);

    const autocar = await autocarService.getAutocarById(id);
    if (!autocar) {
      return {
        success: false,
        error: "Impossible de récupérer l'autocar après mise à jour",
      };
    }
    return {
      success: true,
      autocar,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la mise à jour de l'autocar",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la mise à jour de l'autocar",
    };
  }
}
