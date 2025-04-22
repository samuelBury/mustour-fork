"use server";

import {
  AgeTypeInvalidRangeError,
  AgeTypeOverlapError,
  createAgeTypeService,
  toggleAgeTypeStatusService,
  updateAgeTypeService,
} from "@/services/age-types/age-type.service";
import { getAllAgeTypes } from "@/repository/age-types/queries";
import { AgeTypeData, ageTypeSchema } from "@/types/age-types";
import { logger } from "@/utils/logger";

export async function getAgeTypes() {
  try {
    return {
      success: true,
      data: await getAllAgeTypes(),
    };
  } catch (error) {
    logger({ message: "Failed to fetch age types", context: error }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération des types d'âge",
    };
  }
}

export async function createAgeType(formData: AgeTypeData) {
  try {
    const validationResult = ageTypeSchema.safeParse(formData);

    if (!validationResult.success) {
      return {
        success: false,
        error: "Données de formulaire invalides",
        validationErrors: validationResult.error.format(),
      };
    }

    try {
      const ageType = await createAgeTypeService({
        label: validationResult.data.label,
        minAge: validationResult.data.minAge,
        maxAge: validationResult.data.maxAge,
        isActive: validationResult.data.isActive ?? true,
      });

      return {
        success: true,
        data: ageType,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  } catch (error) {
    logger({ message: "Failed to create age type", context: error }).error();

    if (error instanceof AgeTypeOverlapError) {
      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof AgeTypeInvalidRangeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Erreur lors de la création du type d'âge",
    };
  }
}

export async function updateAgeType(
  id: string,
  formData: Partial<AgeTypeData>
) {
  try {
    if (formData.minAge !== undefined || formData.maxAge !== undefined) {
      const validationResult = ageTypeSchema.safeParse({
        label: "Validation temporaire",
        minAge: formData.minAge ?? 0,
        maxAge: formData.maxAge ?? 100,
        ...formData,
      });

      if (!validationResult.success) {
        return {
          success: false,
          error: "Données de formulaire invalides",
          validationErrors: validationResult.error.format(),
        };
      }
    }

    const ageType = await updateAgeTypeService(id, formData);

    return {
      success: true,
      data: ageType,
    };
  } catch (error) {
    logger({ message: "Failed to update age type", context: error }).error();

    if (error instanceof AgeTypeOverlapError) {
      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof AgeTypeInvalidRangeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Erreur lors de la mise à jour du type d'âge",
    };
  }
}

export async function toggleAgeTypeStatus(id: string, isActive: boolean) {
  try {
    const ageType = await toggleAgeTypeStatusService(id, isActive);

    return {
      success: true,
      data: ageType,
    };
  } catch (error) {
    logger({
      message: "Failed to toggle age type status",
      context: error,
    }).error();

    return {
      success: false,
      error: "Erreur lors de la modification du statut du type d'âge",
    };
  }
}
