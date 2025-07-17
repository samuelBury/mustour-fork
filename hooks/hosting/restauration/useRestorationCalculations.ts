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
  // Totaux combinés par type d'âge (lignes validées + données temporaires)
  const ageTypeTotals = useMemo(() => {
    const totals: Record<string, { buying: number; selling: number }> = {};

    ageTypes.forEach((ageType) => {
      totals[ageType.id] = { buying: 0, selling: 0 };

      // Lignes validées
      restorationLines.forEach((line) => {
        const ageTypeData = line.meals[ageType.id];
        if (ageTypeData) {
          Object.values(ageTypeData).forEach((mealData) => {
            totals[ageType.id].buying += mealData.buyingPrice || 0;
            totals[ageType.id].selling += mealData.sellingPrice || 0;
          });
        }
      });

      // Données temporaires en cours de saisie
      currentMeals.forEach((meal) => {
        const mealData = tempData[ageType.id]?.[meal];
        if (mealData) {
          totals[ageType.id].buying += mealData.buyingPrice || 0;
          totals[ageType.id].selling += mealData.sellingPrice || 0;
        }
      });
    });

    return totals;
  }, [restorationLines, currentMeals, tempData, ageTypes]);

  const grandTotals = useMemo(() => {
    return Object.values(ageTypeTotals).reduce(
      (acc, ageTypeTotal) => {
        acc.buying += ageTypeTotal.buying;
        acc.selling += ageTypeTotal.selling;
        return acc;
      },
      { buying: 0, selling: 0 }
    );
  }, [ageTypeTotals]);

  return {
    ageTypeTotals,
    grandTotals,
  };
}
