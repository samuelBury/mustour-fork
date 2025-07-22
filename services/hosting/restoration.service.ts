import { AgeType } from "@/types";
import { RestorationLine, MealData, MEAL_OPTIONS } from "@/types/restoration";

export class RestorationService {
  static getAvailableStandardMeals(currentMeals: string[]) {
    const standardMeals = [
      { key: "petit-dejeuner", label: "Petit-déjeuner" },
      { key: "dejeuner", label: "Déjeuner" },
      { key: "diner", label: "Dîner" },
      { key: "all", label: "All" },
    ];

    return standardMeals.filter((meal) => !currentMeals.includes(meal.key));
  }

  static getUsedMealTypes(
    restorationLines: RestorationLine[],
    currentEditingLineId: string | null
  ): string[] {
    const used = new Set<string>();
    restorationLines.forEach((line) => {
      if (currentEditingLineId && line.id === currentEditingLineId) {
        return;
      }
      used.add(line.type);
    });
    return Array.from(used);
  }

  static initializeTempData(
    ageTypes: AgeType[],
    meals: string[]
  ): Record<string, Record<string, MealData>> {
    const tempData: Record<string, Record<string, MealData>> = {};
    ageTypes.forEach((ageType) => {
      tempData[ageType.id] = {};
      meals.forEach((meal) => {
        tempData[ageType.id][meal] = {
          included: true,
          buyingPrice: null,
          sellingPrice: null,
        };
      });
    });
    return tempData;
  }

  static detectCustomMealNames(
    meals: Record<string, any>
  ): Record<string, string> {
    const customNames: Record<string, string> = {};
    const standardMealLabels = ["petit-dejeuner", "dejeuner", "diner", "all"];

    Object.keys(meals).forEach((mealName) => {
      if (!standardMealLabels.includes(mealName)) {
        customNames[mealName] = mealName
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      }
    });

    return customNames;
  }

  static restructureTempDataByMeals(
    currentMeals: string[],
    tempData: Record<string, Record<string, MealData>>,
    ageTypes: AgeType[]
  ): Record<string, Record<string, MealData>> {
    const mealsByName: Record<string, Record<string, MealData>> = {};

    currentMeals.forEach((meal) => {
      mealsByName[meal] = {};
      ageTypes.forEach((ageType) => {
        const mealData = tempData[ageType.id]?.[meal];
        if (mealData) {
          mealsByName[meal][ageType.id] = mealData;
        }
      });
    });

    return mealsByName;
  }

  static loadLineDataIntoTemp(
    line: RestorationLine
  ): Record<string, Record<string, MealData>> {
    const tempData: Record<string, Record<string, MealData>> = {};

    Object.entries(line.meals).forEach(([mealName, ageTypeData]) => {
      Object.entries(ageTypeData).forEach(([ageTypeId, mealData]) => {
        if (!tempData[ageTypeId]) {
          tempData[ageTypeId] = {};
        }
        tempData[ageTypeId][mealName] = mealData;
      });
    });

    return tempData;
  }

  static getMealOptionLabel(
    selectedMealOption: string,
    currentMeals: string[]
  ): string {
    const option = Object.values(MEAL_OPTIONS).find(
      (opt) => opt.value === selectedMealOption
    );
    return option ? option.label : currentMeals[0] || "";
  }

  static createRestorationLine(
    id: string,
    type: string,
    label: string,
    meals: Record<string, Record<string, MealData>>
  ): RestorationLine {
    return { id, type, label, meals };
  }

  static async saveRestoration(
    url: string,
    periodId: string | undefined,
    subPeriodId: string | undefined,
    restorationLines: RestorationLine[]
  ): Promise<void> {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        periodId,
        subPeriodId,
        restorationLines,
      }),
    });

    if (!response.ok) {
      throw new Error("Erreur lors de l'enregistrement");
    }
  }
}
