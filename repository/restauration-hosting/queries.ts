import { db } from "@/lib/database/db";
import { MealType } from "@prisma/client";
import { MealDefaultWithRelations } from "@/types/hostingRestoration";

export class MealQueriesRepository {
  // Récupération de tous les types de repas
  async getAllMealTypes(): Promise<MealType[]> {
    return db.mealType.findMany({
      orderBy: { name: "asc" },
    });
  }

  // Récupération des repas par défaut pour une période
  async getMealDefaultsByPeriodId(
    periodId: string
  ): Promise<MealDefaultWithRelations[]> {
    return db.mealDefault.findMany({
      where: { pricingPeriodId: periodId },
      include: {
        mealType: true,
        ageType: true,
      },
    }) as Promise<MealDefaultWithRelations[]>;
  }

  // Vérifier si un type de repas est utilisé dans des périodes autres que celle spécifiée
  async isMealTypeUsedInOtherPeriods(
    mealTypeId: string,
    excludePeriodId: string
  ): Promise<boolean> {
    const count = await db.mealDefault.count({
      where: {
        mealTypeId,
        pricingPeriodId: {
          not: excludePeriodId,
        },
      },
    });

    return count > 0;
  }
}
