"use server";

import { logger } from "@/utils/logger";
import { getHostings } from "@/repository/hosting-age-types/queries";
import { HostingAgeTypeInput } from "@/repository/hosting-age-types/mutations";
import {
  getAvailableAgeTypesForHosting,
  getHostingWithAgeTypes,
  updateHostingAgeTypeAssociations,
} from "@/services/hosting-age-types/hosting-age-type.service";

export async function searchHostings(search?: string, organizationId?: string) {
  try {
    const hostings = await getHostings(organizationId, search);
    return {
      success: true,
      data: hostings,
    };
  } catch (error) {
    logger({ message: "Failed to search hostings", context: error }).error();
    return {
      success: false,
      error: "Erreur lors de la recherche d'hébergements",
    };
  }
}

export async function getHostingDetails(hostingId: string) {
  try {
    const hosting = await getHostingWithAgeTypes(hostingId);

    if (!hosting) {
      return {
        success: false,
        error: "Hébergement non trouvé",
      };
    }

    return {
      success: true,
      data: hosting,
    };
  } catch (error) {
    logger({
      message: "Failed to get hosting details",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération des détails de l'hébergement",
    };
  }
}

export async function getAgeTypesForHosting(hostingId: string) {
  try {
    const result = await getAvailableAgeTypesForHosting(hostingId);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger({
      message: "Failed to get age types for hosting",
      context: error,
    }).error();
    return {
      success: false,
      error:
        "Erreur lors de la récupération des types d'âge pour l'hébergement",
    };
  }
}

export async function updateHostingAgeTypes(
  hostingId: string,
  ageTypes: HostingAgeTypeInput[]
) {
  try {
    const result = await updateHostingAgeTypeAssociations(hostingId, ageTypes);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger({
      message: "Failed to update hosting age types",
      context: error,
    }).error();
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Erreur lors de la mise à jour des types d'âge pour l'hébergement",
    };
  }
}
