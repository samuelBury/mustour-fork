import { MealDefault } from "@prisma/client";

import { MealType } from "@prisma/client";
import { z } from "zod";

export interface MealData {
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

export interface AgeTypeMeals {
  [mealType: string]: MealData;
}

export interface RestorationFormData {
  data: {
    [ageTypeId: string]: AgeTypeMeals;
  };
  halfBoardVariant?: string;
  restorationType?: string;
}

// Type pour la création ou la mise à jour des repas par défaut
export interface MealDefaultCreateInput {
  pricingPeriodId: string;
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

export interface MealDefaultWithRelations extends MealDefault {
  mealType: MealType;
  ageType: {
    id: string;
    label: string;
  };
}

export type MergedMealPrice = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  // prix « par défaut »
  buyingPrice?: number;
  sellingPrice?: number;
  // override de sous-période
  price?: number;
  chargeCount?: number;
  isOverride: boolean;
};

export type MealDefaultDTO = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number;
  sellingPrice?: number;
  mealType?: MealType;
};

export type MealOverrideDTO = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number;
  sellingPrice?: number;
  mealType?: MealType;
};

const mealItemSchema = z.object({
  included: z.boolean().optional(),
  buyingPrice: z.number().optional().nullable(),
  sellingPrice: z.number().nullable().optional(),
});

// Schéma de validation pour les données de formulaire de repas
const mealFormDataSchema = z.record(
  z.string(), // ageTypeId
  z.record(
    z.string(), // mealTypeName
    mealItemSchema
  )
);

// Schéma pour la sauvegarde des repas
export const saveMealDefaultsSchema = z.object({
  periodId: z.string().optional(),
  subPeriodId: z.string().optional(),
  formData: mealFormDataSchema,
  halfBoardVariant: z.string().optional(),
  restorationType: z.string().optional(),
});
