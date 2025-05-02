import { db } from "@/lib/database/db";
import { MealType, MealDefault, MealSubPeriodOverride } from "@prisma/client";
import { MealDefaultCreateInput } from "@/types/hostingRestoration";

export class MealMutationsRepository {
  // Création ou mise à jour d'un repas par défaut
  async upsertMealDefault(data: MealDefaultCreateInput): Promise<MealDefault> {
    return db.mealDefault.upsert({
      where: {
        pricingPeriodId_ageTypeId_mealTypeId: {
          pricingPeriodId: data.pricingPeriodId,
          ageTypeId: data.ageTypeId,
          mealTypeId: data.mealTypeId,
        },
      },
      update: {
        included: data.included,
        // Nécessite un cast pour assurer la compatibilité avec le schéma Prisma
        ...(data.included
          ? { buyingPrice: null, sellingPrice: null }
          : {
              buyingPrice: data.buyingPrice as any,
              sellingPrice: data.sellingPrice as any,
            }),
      },
      create: {
        pricingPeriodId: data.pricingPeriodId,
        ageTypeId: data.ageTypeId,
        mealTypeId: data.mealTypeId,
        included: data.included,
        // Nécessite un cast pour assurer la compatibilité avec le schéma Prisma
        buyingPrice: data.included ? null : (data.buyingPrice as any),
        sellingPrice: data.included ? null : (data.sellingPrice as any),
      },
    });
  }

  // Suppression d'un repas par défaut
  async deleteMealDefault(id: string): Promise<MealDefault> {
    return db.mealDefault.delete({
      where: { id },
    });
  }

  // Suppression de tous les repas par défaut pour une période et un type de repas
  async deleteMealDefaultsByPeriodAndType(
    periodId: string,
    mealTypeId: string
  ): Promise<{ count: number }> {
    return db.mealDefault.deleteMany({
      where: {
        pricingPeriodId: periodId,
        mealTypeId: mealTypeId,
      },
    });
  }

  // Suppression d'un type de repas
  async deleteMealType(id: string): Promise<MealType> {
    return db.mealType.delete({
      where: { id },
    });
  }

  // Création d'un nouveau type de repas
  async createMealType(name: string): Promise<MealType> {
    return db.mealType.create({
      data: { name },
    });
  }

  // Mise à jour d'un type de repas
  async updateMealType(id: string, name: string): Promise<MealType> {
    return db.mealType.update({
      where: { id },
      data: { name },
    });
  }
  // Mettre à jour la variante demi-pension pour un type de repas
  async updateHalfBoardVariant(
    mealTypeName: string,
    variant: string
  ): Promise<MealType> {
    // Trouver le type de repas par son nom (généralement "demi-pension")
    const mealType = await db.mealType.findFirst({
      where: { name: mealTypeName },
    });

    if (!mealType) {
      // Si le type n'existe pas, le créer avec la variante
      return db.mealType.create({
        data: {
          name: mealTypeName,
          halfBoardVariant: variant,
        },
      });
    } else {
      // Sinon, mettre à jour le type existant
      return db.mealType.update({
        where: { id: mealType.id },
        data: { halfBoardVariant: variant },
      });
    }
  }

  async deleteMealSubPeriodOverride(
    id: string
  ): Promise<MealSubPeriodOverride> {
    return db.mealSubPeriodOverride.delete({
      where: { id },
    });
  }

  async upsertMealSubPeriodOverride(data: {
    pricingPeriodId: string;
    pricingSubPeriodId: string;
    ageTypeId: string;
    mealTypeId: string;
    included: boolean;
    buyingPrice?: number | null;
    sellingPrice?: number | null;
  }) {
    return db.mealSubPeriodOverride.upsert({
      where: {
        pricingPeriodId_ageTypeId_mealTypeId: {
          pricingPeriodId: data.pricingPeriodId,
          ageTypeId: data.ageTypeId,
          mealTypeId: data.mealTypeId,
        },
      },
      update: {
        included: data.included,
        buyingPrice: data.buyingPrice,
        sellingPrice: data.sellingPrice,
        pricingSubPeriodId: data.pricingSubPeriodId ?? null,
      },
      create: {
        pricingPeriodId: data.pricingPeriodId,
        pricingSubPeriodId: data.pricingSubPeriodId ?? null,
        ageTypeId: data.ageTypeId,
        mealTypeId: data.mealTypeId,
        included: data.included,
        buyingPrice: data.buyingPrice,
        sellingPrice: data.sellingPrice,
      },
    });
  }
}
