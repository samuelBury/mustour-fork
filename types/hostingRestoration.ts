import { MealDefault } from "@prisma/client";

import { MealType } from "@prisma/client";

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
