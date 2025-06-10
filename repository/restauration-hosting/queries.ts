import { db } from "@/lib/database/db";
import { MealType } from "@prisma/client";
import {
  RestorationLineWithMeals,
  FrontendRestorationLine,
} from "@/types/hostingRestoration";

export class MealQueriesRepository {
  // Récupération de tous les types de repas
  async getAllMealTypes(): Promise<MealType[]> {
    return db.mealType.findMany({
      orderBy: { name: "asc" },
    });
  }

  // NOUVELLES MÉTHODES POUR LE SYSTÈME RESTAURATION
  async getRestorationLinesByPeriodId(
    periodId: string
  ): Promise<RestorationLineWithMeals[]> {
    return db.restorationLine.findMany({
      where: {
        pricingPeriodId: periodId,
        pricingSubPeriodId: null,
      },
      include: {
        meals: {
          include: {
            ageType: true,
            mealType: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    }) as Promise<RestorationLineWithMeals[]>;
  }

  async getRestorationLinesBySubPeriodId(
    subPeriodId: string
  ): Promise<RestorationLineWithMeals[]> {
    return db.restorationLine.findMany({
      where: {
        pricingSubPeriodId: subPeriodId,
      },
      include: {
        meals: {
          include: {
            ageType: true,
            mealType: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    }) as Promise<RestorationLineWithMeals[]>;
  }

  // Transformer les données DB vers le format frontend
  transformToFrontendFormat(
    dbLines: RestorationLineWithMeals[]
  ): FrontendRestorationLine[] {
    return dbLines.map((line) => {
      const meals: Record<string, Record<string, any>> = {};

      // Grouper par nom de repas
      const mealsByType = line.meals.reduce((acc, meal) => {
        const mealName = meal.mealType.name;
        if (!acc[mealName]) {
          acc[mealName] = {};
        }
        acc[mealName][meal.ageTypeId] = {
          included: true,
          buyingPrice: meal.buyingPrice,
          sellingPrice: meal.sellingPrice,
        };
        return acc;
      }, {} as Record<string, Record<string, any>>);

      return {
        id: line.id,
        type: line.type,
        label: line.label,
        meals: mealsByType,
      };
    });
  }
}
