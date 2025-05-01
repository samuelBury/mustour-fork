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
