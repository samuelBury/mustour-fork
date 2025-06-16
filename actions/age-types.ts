"use server";

import {
  AgeTypeInvalidRangeError,
  AgeTypeDuplicateLabelError,
  createAgeTypeService,
  toggleAgeTypeStatusService,
  updateAgeTypeService,
  deleteAgeTypeService,
} from "@/services/age-types/age-type.service";
import { getAllAgeTypes } from "@/repository/age-types/queries";
import {
  AgeTypeFormData,
  ageTypeSchema,
  AgeTypeServiceData,
} from "@/types/age-types";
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

export async function createAgeType(formData: AgeTypeFormData) {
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
      // Map iconPath to iconClass for database compatibility
      const { iconPath, ...restData } = validationResult.data;
      const serviceData: AgeTypeServiceData = {
        ...restData,
        iconClass: iconPath,
      };

      const ageType = await createAgeTypeService(serviceData);

      return {
        success: true,
        data: ageType,
      };
    } catch (error) {
      if (
        error instanceof AgeTypeDuplicateLabelError ||
        error instanceof AgeTypeInvalidRangeError
      ) {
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
  } catch (error) {
    logger({ message: "Failed to create age type", context: error }).error();

    if (error instanceof AgeTypeDuplicateLabelError) {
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
  formData: Partial<AgeTypeFormData>
) {
  try {
    if (
      formData.baseType !== undefined ||
      formData.label !== undefined ||
      formData.minAge !== undefined ||
      formData.maxAge !== undefined
    ) {
      const validationResult = ageTypeSchema.safeParse(formData);

      if (!validationResult.success) {
        return {
          success: false,
          error: "Données de formulaire invalides",
          validationErrors: validationResult.error.format(),
        };
      }
    }

    // Map iconPath to iconClass for database compatibility if iconPath is present
    const { iconPath, ...restData } = formData;
    const serviceData: Partial<AgeTypeServiceData> = {
      ...restData,
    };

    if (iconPath !== undefined) {
      serviceData.iconClass = iconPath;
    }

    const ageType = await updateAgeTypeService(id, serviceData);

    return {
      success: true,
      data: ageType,
    };
  } catch (error) {
    logger({ message: "Failed to update age type", context: error }).error();

    if (error instanceof AgeTypeDuplicateLabelError) {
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

export async function deleteAgeType(id: string) {
  try {
    const ageType = await deleteAgeTypeService(id);

    return {
      success: true,
      data: ageType,
    };
  } catch (error) {
    logger({
      message: "Failed to delete age type",
      context: error,
    }).error();

    return {
      success: false,
      error: "Erreur lors de la suppression du type d'âge",
    };
  }
}
