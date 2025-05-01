export type MealData = {
  included: boolean;
  buyingPrice: string;
  sellingPrice: string;
};

export type SubmittedRestorationData = {
  [ageTypeId: string]: {
    [mealKey: string]: MealData;
  };
};

export type RestorationFormData = {
  data: SubmittedRestorationData;
  halfBoardVariant?: string;
};
