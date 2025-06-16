import { getAgeTypeById } from "@/repository/age-types/queries";
import {
  createAgeType,
  updateAgeType,
  toggleAgeTypeStatus,
  deleteAgeType,
} from "@/repository/age-types/mutations";
import { AgeTypeFormData, AgeTypeServiceData } from "@/types/age-types";

// Type pour les données du service (avec iconClass au lieu d'iconPath)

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

export const getFinalLabel = (data: AgeTypeServiceData | AgeTypeFormData) => {
  if (data.includeAgeRange) {
    return `${data.label} (${data.minAge}-${data.maxAge} ans)`;
  }
  return data.label;
};

export const createAgeTypeService = async (data: AgeTypeServiceData) => {
  // Valider la plage d'âge
  validateAgeTypeRange(data.minAge, data.maxAge);

  // Obtenir le libellé final avec plage d'âge si nécessaire
  const finalLabel = getFinalLabel(data);

  return createAgeType({
    baseType: data.baseType,
    label: data.label,
    minAge: data.minAge,
    maxAge: data.maxAge,
    includeAgeRange: data.includeAgeRange,
    isActive: data.isActive ?? true,
    iconClass: data.iconClass,
    outsideParentRoom: data.outsideParentRoom,
  });
};

export const updateAgeTypeService = async (
  id: string,
  data: Partial<AgeTypeServiceData>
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
