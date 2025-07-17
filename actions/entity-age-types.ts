"use server";

import { logger } from "@/utils/logger";
import { getHostings } from "@/repository/hosting-age-types/queries";
import { getFlights } from "@/repository/flight-age-types/queries";
import { HostingAgeTypeInput } from "@/repository/hosting-age-types/mutations";
import { FlightAgeTypeInput } from "@/repository/flight-age-types/mutations";
import {
  getAvailableAgeTypesForEntity,
  getEntityWithAgeTypes,
  updateEntityAgeTypeAssociations,
  EntityAgeTypeInput,
} from "@/services/age-type.service";
import { EntityType } from "@/types/hosting-age-types";

const ENTITY_SEARCH_HANDLERS = {
  hosting: getHostings,
  flight: getFlights,
} as const;

export async function searchEntities(
  entityType: EntityType,
  search?: string,
  organizationId?: string
) {
  try {
    const searchHandler = ENTITY_SEARCH_HANDLERS[entityType];

    if (!searchHandler) {
      throw new Error(`Type d'entité non supporté: ${entityType}`);
    }

    const entities = await searchHandler(organizationId, search);

    return {
      success: true,
      data: entities,
    };
  } catch (error) {
    logger({
      message: `Failed to search ${entityType}s`,
      context: error,
    }).error();
    return {
      success: false,
      error: `Erreur lors de la recherche de ${entityType}s`,
    };
  }
}

export async function getEntityDetails(
  entityType: EntityType,
  entityId: string
) {
  try {
    const entity = await getEntityWithAgeTypes(entityType, entityId);

    if (!entity) {
      return {
        success: false,
        error: `${entityType} non trouvé`,
      };
    }

    return {
      success: true,
      data: entity,
    };
  } catch (error) {
    logger({
      message: `Failed to get ${entityType} details`,
      context: error,
    }).error();
    return {
      success: false,
      error: `Erreur lors de la récupération des détails du ${entityType}`,
    };
  }
}

export async function getAgeTypesForEntity(
  entityType: EntityType,
  entityId: string
) {
  try {
    const result = await getAvailableAgeTypesForEntity(entityType, entityId);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger({
      message: `Failed to get age types for ${entityType}`,
      context: error,
    }).error();
    return {
      success: false,
      error: `Erreur lors de la récupération des types d'âge pour le ${entityType}`,
    };
  }
}

export async function updateEntityAgeTypes(
  entityType: EntityType,
  entityId: string,
  ageTypes: EntityAgeTypeInput[]
) {
  try {
    const result = await updateEntityAgeTypeAssociations(
      entityType,
      entityId,
      ageTypes
    );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger({
      message: `Failed to update ${entityType} age types`,
      context: error,
    }).error();
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : `Erreur lors de la mise à jour des types d'âge pour le ${entityType}`,
    };
  }
}

// === WRAPPER FUNCTIONS POUR COMPATIBILITÉ ===

// Hosting wrappers (pour ne pas casser le code existant)
export async function getHostingDetails(hostingId: string) {
  return getEntityDetails("hosting", hostingId);
}

export async function getAgeTypesForHosting(hostingId: string) {
  return getAgeTypesForEntity("hosting", hostingId);
}

export async function updateHostingAgeTypes(
  hostingId: string,
  ageTypes: HostingAgeTypeInput[]
) {
  return updateEntityAgeTypes("hosting", hostingId, ageTypes);
}

// Flight wrappers (nouvelles fonctions)
export async function getFlightDetails(flightId: string) {
  return getEntityDetails("flight", flightId);
}

export async function getAgeTypesForFlight(flightId: string) {
  return getAgeTypesForEntity("flight", flightId);
}

export async function updateFlightAgeTypes(
  flightId: string,
  ageTypes: FlightAgeTypeInput[]
) {
  return updateEntityAgeTypes("flight", flightId, ageTypes);
}
