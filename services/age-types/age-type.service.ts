import { getAgeTypeById } from "@/repository/age-types/queries";
import {
  createAgeType,
  updateAgeType,
  toggleAgeTypeStatus,
  deleteAgeType,
} from "@/repository/age-types/mutations";
import { AgeTypeFormData } from "@/types/age-types";
import { handleGlobalAssociations } from "./afterHooks";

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

  const ageType = await createAgeType({
    baseType: data.baseType,
    label: data.label,
    minAge: data.minAge,
    maxAge: data.maxAge,
    ageUnit: data.ageUnit ?? "YEARS",
    includeAgeRange: data.includeAgeRange,
    isActive: data.isActive ?? true,
    isGlobalForHostings: data.isGlobalForHostings ?? false,
    isGlobalForFlights: data.isGlobalForFlights ?? false,
    iconPath: data.iconPath,
    outsideParentRoom: data.outsideParentRoom,
    isSingleRoom: data.isSingleRoom,
    maxAgeDeltaInMonths: data.maxAgeDeltaInMonths,
  });

  // Si des associations globales sont activées, créer les associations
  if (data.isGlobalForHostings || data.isGlobalForFlights) {
    await handleGlobalAssociations(
      ageType.id,
      data.isGlobalForHostings ?? false,
      data.isGlobalForFlights ?? false
    );
  }

  return ageType;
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

  const updatedAgeType = await updateAgeType(id, data);

  if (data.isGlobalForHostings || data.isGlobalForFlights) {
    await handleGlobalAssociations(
      updatedAgeType.id,
      data.isGlobalForHostings ?? false,
      data.isGlobalForFlights ?? false
    );
  }

  return updatedAgeType;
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
