import { db } from "@/lib/database/db";
import { MealType } from "@prisma/client";
import { FrontendRestorationLine } from "@/types/hostingRestoration";

export class MealMutationsRepository {
  async saveRestorationLines(
    periodId?: string,
    subPeriodId?: string,
    frontendLines: FrontendRestorationLine[] = []
  ): Promise<void> {
    // Supprimer les anciennes lignes
    if (periodId) {
      await db.restorationLine.deleteMany({
        where: {
          pricingPeriodId: periodId,
          pricingSubPeriodId: null,
        },
      });
    }

    if (subPeriodId) {
      await db.restorationLine.deleteMany({
        where: {
          pricingSubPeriodId: subPeriodId,
        },
      });
    }

    // Créer les nouvelles lignes
    for (const frontendLine of frontendLines) {
      const restorationLine = await db.restorationLine.create({
        data: {
          type: frontendLine.type,
          label: frontendLine.label,
          pricingPeriodId: periodId,
          pricingSubPeriodId: subPeriodId,
        },
      });

      // Créer les repas pour cette ligne
      const mealsToCreate = [];

      for (const [mealName, ageTypeData] of Object.entries(
        frontendLine.meals
      )) {
        // Trouver ou créer le type de repas
        const mealType = await this.upsertMealType(mealName);

        // Créer les données pour chaque type d'âge
        for (const [ageTypeId, mealData] of Object.entries(ageTypeData)) {
          mealsToCreate.push({
            restorationLineId: restorationLine.id,
            ageTypeId: ageTypeId,
            mealTypeId: mealType.id,
            buyingPrice: mealData.buyingPrice || 0,
            sellingPrice: mealData.sellingPrice || 0,
          });
        }
      }

      if (mealsToCreate.length > 0) {
        await db.restorationMeal.createMany({
          data: mealsToCreate,
        });
      }
    }
  }

  async createMealType(name: string): Promise<MealType> {
    return db.mealType.create({
      data: { name },
    });
  }

  async upsertMealType(name: string): Promise<MealType> {
    return db.mealType.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
}
