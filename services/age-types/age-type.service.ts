import { getAllAgeTypes, getAgeTypeById } from "@/repository/age-types/queries";
import {
  createAgeType,
  updateAgeType,
  toggleAgeTypeStatus,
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
    return `${data.label} (${data.minAge}-${data.maxAge} ans)`;
  }
  return data.label;
};

export const checkLabelUniqueness = async (
  label: string,
  currentId?: string
): Promise<boolean> => {
  const existingAgeTypes = await getAllAgeTypes();

  for (const ageType of existingAgeTypes) {
    // Ignorer la comparaison avec le type d'âge en cours de modification
    if (currentId && ageType.id === currentId) {
      continue;
    }

    const existingLabel = ageType.includeAgeRange
      ? `${ageType.label} (${ageType.minAge}-${ageType.maxAge} ans)`
      : ageType.label;

    if (existingLabel === label) {
      return false; // Doublon trouvé
    }
  }

  return true; // Pas de doublon
};

export const createAgeTypeService = async (data: AgeTypeFormData) => {
  // Valider la plage d'âge
  validateAgeTypeRange(data.minAge, data.maxAge);

  // Obtenir le libellé final avec plage d'âge si nécessaire
  const finalLabel = getFinalLabel(data);

  // Vérifier l'unicité du libellé final
  const isLabelUnique = await checkLabelUniqueness(finalLabel);
  if (!isLabelUnique) {
    throw new AgeTypeDuplicateLabelError(
      "Ce libellé existe déjà. Veuillez choisir un autre libellé ou modifier la plage d'âge."
    );
  }

  return createAgeType({
    baseType: data.baseType,
    label: data.label,
    minAge: data.minAge,
    maxAge: data.maxAge,
    includeAgeRange: data.includeAgeRange,
    isActive: data.isActive ?? true,
    iconClass: data.iconClass,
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

    const isLabelUnique = await checkLabelUniqueness(finalLabel, id);
    if (!isLabelUnique) {
      throw new AgeTypeDuplicateLabelError(
        "Ce libellé existe déjà. Veuillez choisir un autre libellé ou modifier la plage d'âge."
      );
    }
  }

  return updateAgeType(id, data);
};

export const toggleAgeTypeStatusService = async (
  id: string,
  isActive: boolean
) => {
  return toggleAgeTypeStatus(id, isActive);
};
