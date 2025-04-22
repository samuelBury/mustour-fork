import { getAllAgeTypes, getAgeTypeById } from "@/repository/age-types/queries";
import {
  createAgeType,
  updateAgeType,
  toggleAgeTypeStatus,
} from "@/repository/age-types/mutations";
import { AgeTypeData } from "@/types/age-types";

export class AgeTypeOverlapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgeTypeOverlapError";
  }
}

export class AgeTypeInvalidRangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgeTypeInvalidRangeError";
  }
}

export const validateAgeTypeRange = (minAge: number, maxAge: number) => {
  if (minAge > maxAge) {
    throw new AgeTypeInvalidRangeError(
      "L'âge minimum doit être inférieur ou égal à l'âge maximum"
    );
  }
};

export const checkAgeTypeOverlap = async (
  minAge: number,
  maxAge: number,
  currentId?: string
): Promise<boolean> => {
  const existingAgeTypes = await getAllAgeTypes();

  for (const ageType of existingAgeTypes) {
    // Ignorer la comparaison avec le type d'âge en cours de modification
    if (currentId && ageType.id === currentId) {
      continue;
    }

    // Vérifier les chevauchements
    // Il y a chevauchement si:
    // - minAge est compris entre ageType.minAge et ageType.maxAge
    // - maxAge est compris entre ageType.minAge et ageType.maxAge
    // - minAge <= ageType.minAge ET maxAge >= ageType.maxAge
    if (
      (minAge >= ageType.minAge && minAge <= ageType.maxAge) ||
      (maxAge >= ageType.minAge && maxAge <= ageType.maxAge) ||
      (minAge <= ageType.minAge && maxAge >= ageType.maxAge)
    ) {
      return true; // Chevauchement détecté
    }
  }

  return false; // Pas de chevauchement
};

export const createAgeTypeService = async (
  data: AgeTypeData
): Promise<{ success: boolean; error?: string } | AgeTypeData> => {
  validateAgeTypeRange(data.minAge, data.maxAge);

  const hasOverlap = await checkAgeTypeOverlap(data.minAge, data.maxAge);

  if (hasOverlap) {
    throw new AgeTypeOverlapError(
      "Cette plage d'âge chevauche une plage existante"
    );
  }

  return createAgeType({
    label: data.label,
    minAge: data.minAge,
    maxAge: data.maxAge,
    isActive: data.isActive ?? true,
  });
};

export const updateAgeTypeService = async (
  id: string,
  data: Partial<AgeTypeData>
) => {
  // Récupérer le type d'âge actuel pour avoir les valeurs complètes
  const currentAgeType = await getAgeTypeById(id);

  if (!currentAgeType) {
    throw new Error("Type d'âge non trouvé");
  }

  const updatedMinAge = data.minAge ?? currentAgeType.minAge;
  const updatedMaxAge = data.maxAge ?? currentAgeType.maxAge;

  // Valider la plage d'âge
  validateAgeTypeRange(updatedMinAge, updatedMaxAge);

  // Vérifier les chevauchements
  const hasOverlap = await checkAgeTypeOverlap(
    updatedMinAge,
    updatedMaxAge,
    id
  );

  if (hasOverlap) {
    throw new AgeTypeOverlapError(
      "Cette plage d'âge chevauche une plage existante"
    );
  }

  return updateAgeType(id, data);
};

export const toggleAgeTypeStatusService = async (
  id: string,
  isActive: boolean
) => {
  return toggleAgeTypeStatus(id, isActive);
};
