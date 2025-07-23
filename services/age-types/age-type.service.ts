import { getAgeTypeById } from "@/repository/age-types/queries";
import {
  createAgeType,
  updateAgeType,
  toggleAgeTypeStatus,
  deleteAgeType,
} from "@/repository/age-types/mutations";
import { AgeTypeFormData } from "@/types/age-types";

export class AgeTypeInvalidRangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgeTypeInvalidRangeError";
  }
}

export class AgeTypeDuplicateLabelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgeTypeDuplicateLabelError";
  }
}

export const validateAgeTypeRange = (minAge: number, maxAge: number) => {
  if (minAge > maxAge) {
    throw new AgeTypeInvalidRangeError(
      "L'âge minimum doit être inférieur ou égal à l'âge maximum"
    );
  }
};

export const getFinalLabel = (data: AgeTypeFormData) => {
  if (data.includeAgeRange) {
    const unitLabel = data.ageUnit === "MONTHS" ? "mois" : "ans";
    return `${data.label} (${data.minAge}-${data.maxAge} ${unitLabel})`;
  }
  return data.label;
};

export const createAgeTypeService = async (data: AgeTypeFormData) => {
  // Valider la plage d'âge
  validateAgeTypeRange(data.minAge, data.maxAge);

  // Obtenir le libellé final avec plage d'âge si nécessaire
  const finalLabel = getFinalLabel(data);

  return createAgeType({
    baseType: data.baseType,
    label: data.label,
    minAge: data.minAge,
    maxAge: data.maxAge,
    ageUnit: data.ageUnit ?? "YEARS",
    includeAgeRange: data.includeAgeRange,
    isActive: data.isActive ?? true,
    iconPath: data.iconPath,
    outsideParentRoom: data.outsideParentRoom,
  });
};

export const updateAgeTypeService = async (
  id: string,
  data: Partial<AgeTypeFormData>
) => {
  // Récupérer le type d'âge actuel pour avoir les valeurs complètes
  const currentAgeType = await getAgeTypeById(id);

  if (!currentAgeType) {
    throw new Error("Type d'âge non trouvé");
  }

  // Valider la plage d'âge si elle est modifiée
  if (data.minAge !== undefined || data.maxAge !== undefined) {
    validateAgeTypeRange(
      data.minAge ?? currentAgeType.minAge,
      data.maxAge ?? currentAgeType.maxAge
    );
  }

  // Vérifier l'unicité du libellé si celui-ci est modifié
  if (
    data.label !== undefined ||
    data.includeAgeRange !== undefined ||
    data.minAge !== undefined ||
    data.maxAge !== undefined
  ) {
    const finalLabel = getFinalLabel({
      ...currentAgeType,
      label: data.label ?? currentAgeType.label,
      minAge: data.minAge ?? currentAgeType.minAge,
      maxAge: data.maxAge ?? currentAgeType.maxAge,
      includeAgeRange: data.includeAgeRange ?? currentAgeType.includeAgeRange,
    } as AgeTypeFormData);
  }

  return updateAgeType(id, data);
};

export const toggleAgeTypeStatusService = async (
  id: string,
  isActive: boolean
) => {
  return toggleAgeTypeStatus(id, isActive);
};

export const deleteAgeTypeService = async (id: string) => {
  return deleteAgeType(id);
};
