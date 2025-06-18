import { useMemo } from "react";
import { RestorationLine, MealData } from "@/types/restoration";
import { AgeType } from "@prisma/client";

interface CalculationProps {
  restorationLines: RestorationLine[];
  currentMeals: string[];
  tempData: Record<string, Record<string, MealData>>;
  ageTypes: AgeType[];
}

export function useRestorationCalculations({
  restorationLines,
  currentMeals,
  tempData,
  ageTypes,
}: CalculationProps) {
  const currentTotals = useMemo(() => {
    return currentMeals.reduce(
      (acc, meal) => {
        ageTypes.forEach((ageType) => {
          const mealData = tempData[ageType.id]?.[meal];
          if (mealData) {
            acc.buying += mealData.buyingPrice || 0;
            acc.selling += mealData.sellingPrice || 0;
          }
        });
        return acc;
      },
      { buying: 0, selling: 0 }
    );
  }, [currentMeals, tempData, ageTypes]);

  const grandTotals = useMemo(() => {
    return restorationLines.reduce(
      (acc, line) => {
        Object.values(line.meals).forEach((ageTypeData) => {
          Object.values(ageTypeData).forEach((mealData) => {
            acc.buying += mealData.buyingPrice || 0;
            acc.selling += mealData.sellingPrice || 0;
          });
        });
        return acc;
      },
      { buying: 0, selling: 0 }
    );
  }, [restorationLines]);

  return {
    currentTotals,
    grandTotals,
  };
}