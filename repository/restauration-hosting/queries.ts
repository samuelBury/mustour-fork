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

  // Récupération du type de restauration pour une période
  async getPeriodRestorationType(periodId: string): Promise<string | null> {
    const period = await db.pricingPeriod.findUnique({
      where: { id: periodId },
      select: { restorationType: true },
    });
    return period?.restorationType || null;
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

  async getSubPeriodMealDefaults(subPeriodId: string) {
    const sub = await db.pricingSubPeriod.findUnique({
      where: { id: subPeriodId },
      select: { pricingPeriodId: true },
    });

    if (!sub) throw new Error("Sub-period not found");

    // 2️⃣ En transaction, charger les defaults et les overrides
    const [defaults, overrides] = await db.$transaction([
      db.mealDefault.findMany({
        where: { pricingPeriodId: sub.pricingPeriodId },
        include: {
          mealType: true,
          ageType: true,
        },
      }),
      db.mealSubPeriodOverride.findMany({
        where: { pricingSubPeriodId: subPeriodId },
        include: {
          mealType: true,
          ageType: true,
        },
      }),
    ]);

    return { defaults, overrides };
  }
}
