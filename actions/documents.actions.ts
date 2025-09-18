"use server";

import { flightService } from "@/lib/services/flightServices";
import { autocarService } from "@/lib/services/autocarService";
import { documentService } from "@/lib/services/documentService";
import { DocumentData } from "@/types";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";

export interface DocumentsResponse {
  success: boolean;
  error?: string;
  documents?: DocumentData[];
}

export async function getProductDocuments(
  entityType: "flight" | "autocar" | "pricingPeriod",
  entityId: string
): Promise<DocumentsResponse> {
  try {
    if (entityType === "flight") {
      const flight = await flightService.getFlightById(entityId);
      if (!flight) {
        return {
          success: false,
          error: "Vol non trouvé",
        };
      }
      return {
        success: true,
        documents: flight.documents || [],
      };
    } else if (entityType === "autocar") {
      const autocar = await autocarService.getAutocarById(entityId);
      if (!autocar) {
        return {
          success: false,
          error: "Autocar non trouvé",
        };
      }
      return {
        success: true,
        documents: autocar.documents || [],
      };
    } else if (entityType === "pricingPeriod") {
      const { pricingRepository } = await import("@/repository/pricing/queries");
      const period = await pricingRepository.getPricingPeriodById(entityId);
      if (!period) {
        return {
          success: false,
          error: "Période non trouvée",
        };
      }
      return {
        success: true,
        documents: period.documents || [],
      };
    }

    return {
      success: false,
      error: "Type d'entité non supporté",
    };
  } catch (error) {
    logger({
      message: "Failed to get product documents",
      context: {
        entityType,
        entityId,
        error,
      },
    }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération des documents",
    };
  }
}

export async function updateProductDocuments(
  entityType: "flight" | "autocar" | "pricingPeriod",
  entityId: string,
  documents: DocumentData[]
): Promise<DocumentsResponse> {
  try {
    // Récupérer l'entité existante pour avoir les documents actuels
    let existing: { documents?: DocumentData[] } | null = null;

    if (entityType === "flight") {
      existing = await flightService.getFlightById(entityId);
    } else if (entityType === "autocar") {
      existing = await autocarService.getAutocarById(entityId);
    } else if (entityType === "pricingPeriod") {
      const { pricingRepository } = await import("@/repository/pricing/queries");
      existing = await pricingRepository.getPricingPeriodById(entityId);
    }

    if (!existing) {
      const entityLabel =
        entityType === "flight" ? "Vol" :
        entityType === "autocar" ? "Autocar" :
        "Période";
      return {
        success: false,
        error: `${entityLabel} non trouvé`,
      };
    }

    const existingDocs = existing.documents || [];

    // Les nouveaux documents sont ceux qui ont un fichier attaché
    const newDocs = documents.filter((doc) => doc.file);

    // Les documents existants à garder sont ceux qui n'ont pas de fichier (déjà uploadés)
    const keptDocIds = documents
      .filter((doc) => !doc.file && doc.id)
      .map((d) => d.id!);

    // Les documents à supprimer sont ceux qui ne sont pas dans la liste des documents gardés
    const docsToDelete = existingDocs
      .filter((doc) => doc.id && !keptDocIds.includes(doc.id))
      .map((d) => d.id!);

    // Supprimer les documents qui ne sont plus nécessaires
    if (docsToDelete.length > 0) {
      await documentService.deleteDocuments(docsToDelete, entityType);
    }

    // Uploader les nouveaux documents
    if (newDocs.length > 0) {
      await documentService.uploadDocuments(newDocs, entityId, entityType);
    }

    // Revalider les paths
    if (entityType === "flight") {
      revalidatePath("/dashboard/flight");
      revalidatePath(`/dashboard/flight/${entityId}`);
    } else if (entityType === "autocar") {
      revalidatePath("/dashboard/autocar");
      revalidatePath(`/dashboard/autocar/${entityId}`);
    } else if (entityType === "pricingPeriod") {
      revalidatePath("/dashboard/hebergement");
    }

    // Récupérer les documents mis à jour
    let updated: { documents?: DocumentData[] } | null = null;

    if (entityType === "flight") {
      updated = await flightService.getFlightById(entityId);
    } else if (entityType === "autocar") {
      updated = await autocarService.getAutocarById(entityId);
    } else if (entityType === "pricingPeriod") {
      const { pricingRepository } = await import("@/repository/pricing/queries");
      updated = await pricingRepository.getPricingPeriodById(entityId);
    }

    return {
      success: true,
      documents: updated?.documents || [],
    };
  } catch (error) {
    logger({
      message: "Failed to update product documents",
      context: {
        entityType,
        entityId,
        error,
      },
    }).error();
    return {
      success: false,
      error: "Erreur lors de la mise à jour des documents",
    };
  }
}
