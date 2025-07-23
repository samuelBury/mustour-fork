import {
  getHostingById,
  getHostingAgeTypes,
} from "@/repository/hosting-age-types/queries";
import {
  HostingAgeTypeInput,
  updateHostingAgeTypes,
} from "@/repository/hosting-age-types/mutations";
import {
  getFlightById,
  getFlightAgeTypes,
} from "@/repository/flight-age-types/queries";
import {
  FlightAgeTypeInput,
  updateFlightAgeTypes,
} from "@/repository/flight-age-types/mutations";
import { getAllActiveAgeTypes } from "@/repository/age-types/queries";
import { AgeType } from "@prisma/client";
import { EntityType } from "@/types/hosting-age-types";
import { checkOverlapsInList, AgeTypeForOverlap } from "@/utils/age-overlap";

// Type étendu pour inclure outsideParentRoom et ageUnit
type AgeTypeWithOutsideParentRoom = AgeType & {
  outsideParentRoom?: boolean;
  ageUnit?: "YEARS" | "MONTHS";
};

export interface EntityAgeTypeAssociation {
  id: string;
  ageTypeId: string;
  order: number;
  isActive: boolean;
  ageType: AgeTypeWithOutsideParentRoom;
}

export type EntityAgeTypeInput = HostingAgeTypeInput | FlightAgeTypeInput;

// Configuration pour chaque type d'entité
const ENTITY_CONFIGS = {
  hosting: {
    getById: getHostingById,
    getEntityAgeTypes: getHostingAgeTypes,
    updateEntityAgeTypes: updateHostingAgeTypes,
  },
  flight: {
    getById: getFlightById,
    getEntityAgeTypes: getFlightAgeTypes,
    updateEntityAgeTypes: updateFlightAgeTypes,
  },
};

export class AgeTypeOverlapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgeTypeOverlapError";
  }
}

export async function getEntityWithAgeTypes(
  entityType: EntityType,
  entityId: string
) {
  const config = ENTITY_CONFIGS[entityType];
  return config.getById(entityId);
}

export async function getAvailableAgeTypesForEntity(
  entityType: EntityType,
  entityId: string
) {
  const config = ENTITY_CONFIGS[entityType];

  // Obtenir tous les types d'âge actifs
  const allActiveAgeTypes = await getAllActiveAgeTypes();

  // Obtenir les types d'âge déjà associés à cette entité
  const existingAssociations = await config.getEntityAgeTypes(entityId);

  // Identifier les IDs des types d'âge déjà associés
  const associatedIds = new Set(
    existingAssociations.map(
      (assoc: EntityAgeTypeAssociation) => assoc.ageTypeId
    )
  );

  // Filtrer pour obtenir uniquement les types d'âge non associés
  return {
    available: allActiveAgeTypes.filter(
      (ageType) => !associatedIds.has(ageType.id)
    ),
    associated: existingAssociations,
  };
}


// Vérifie si des tranches d'âge se chevauchent parmi une liste de types d'âge
export async function checkAgeTypeOverlaps(
  ageTypeIds: string[]
): Promise<{ hasOverlap: boolean; message?: string }> {
  if (ageTypeIds.length <= 1) {
    return { hasOverlap: false };
  }

  // Récupérer tous les types d'âge pour vérifier leurs tranches
  const allAgeTypes =
    (await getAllActiveAgeTypes()) as AgeTypeWithOutsideParentRoom[];

  // Filtrer pour ne garder que les types d'âge concernés et les convertir au bon type
  const selectedAgeTypes: AgeTypeForOverlap[] = allAgeTypes
    .filter((ageType) => ageTypeIds.includes(ageType.id))
    .map((ageType) => ({
      id: ageType.id,
      label: ageType.label,
      minAge: ageType.minAge,
      maxAge: ageType.maxAge,
      ageUnit: ageType.ageUnit,
      outsideParentRoom: ageType.outsideParentRoom
    }));

  // Utiliser la fonction utilitaire pour vérifier les chevauchements
  return checkOverlapsInList(selectedAgeTypes);
}

export async function updateEntityAgeTypeAssociations(
  entityType: EntityType,
  entityId: string,
  associations: EntityAgeTypeInput[]
) {
  const config = ENTITY_CONFIGS[entityType];

  // Valider que tous les types d'âge existent et sont actifs
  const allActiveAgeTypes =
    (await getAllActiveAgeTypes()) as AgeTypeWithOutsideParentRoom[];
  const activeAgeTypeIds = new Set(allActiveAgeTypes.map((type) => type.id));

  // Vérifier que tous les types d'âge dans les associations sont valides
  const invalidAgeTypes = associations.filter(
    (assoc) => !activeAgeTypeIds.has(assoc.ageTypeId)
  );

  if (invalidAgeTypes.length > 0) {
    throw new Error(
      "Certains types d'âge sélectionnés n'existent pas ou ne sont pas actifs"
    );
  }

  // Vérifier les chevauchements de tranches d'âge
  const ageTypeIds = associations.map((assoc) => assoc.ageTypeId);
  const overlapCheck = await checkAgeTypeOverlaps(ageTypeIds);

  if (overlapCheck.hasOverlap) {
    throw new AgeTypeOverlapError(
      overlapCheck.message || "Des tranches d'âge se chevauchent"
    );
  }

  // Mettre à jour les associations
  return config.updateEntityAgeTypes(entityId, associations);
}

// === WRAPPER FUNCTIONS POUR COMPATIBILITÉ ===

// Hosting wrappers (pour ne pas casser le code existant)
export async function getHostingWithAgeTypes(hostingId: string) {
  return getEntityWithAgeTypes("hosting", hostingId);
}

export async function getAvailableAgeTypesForHosting(hostingId: string) {
  return getAvailableAgeTypesForEntity("hosting", hostingId);
}

export async function updateHostingAgeTypeAssociations(
  hostingId: string,
  associations: HostingAgeTypeInput[]
) {
  return updateEntityAgeTypeAssociations("hosting", hostingId, associations);
}

// Flight wrappers (nouvelles fonctions)
export async function getFlightWithAgeTypes(flightId: string) {
  return getEntityWithAgeTypes("flight", flightId);
}

export async function getAvailableAgeTypesForFlight(flightId: string) {
  return getAvailableAgeTypesForEntity("flight", flightId);
}

export async function updateFlightAgeTypeAssociations(
  flightId: string,
  associations: FlightAgeTypeInput[]
) {
  return updateEntityAgeTypeAssociations("flight", flightId, associations);
}
