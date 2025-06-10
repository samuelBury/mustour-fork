import { db } from "@/lib/database/db";
import {
  MealType,
  MealDefault,
  MealSubPeriodOverride,
  PricingPeriod,
} from "@prisma/client";
import { MealDefaultCreateInput } from "@/types/hostingRestoration";

interface UpsertMealSubPeriodOverrideInput {
  pricingPeriodId: string;
  pricingSubPeriodId: string;
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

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
        buyingPrice: data.buyingPrice,
        sellingPrice: data.sellingPrice,
      },
      create: {
        pricingPeriodId: data.pricingPeriodId,
        ageTypeId: data.ageTypeId,
        mealTypeId: data.mealTypeId,
        included: data.included,
        buyingPrice: data.buyingPrice,
        sellingPrice: data.sellingPrice,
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

  // Suppression de tous les repas par défaut pour une période
  async deleteMealDefaultsByPeriodId(
    periodId: string
  ): Promise<{ count: number }> {
    return db.mealDefault.deleteMany({
      where: {
        pricingPeriodId: periodId,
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

  // Mettre à jour le type de restauration d'une période
  // TODO: Ajouter le champ restorationType au schéma PricingPeriod
  async updatePeriodRestorationType(
    periodId: string,
    restorationType: string
  ): Promise<PricingPeriod> {
    // Temporairement commenté car le champ n'existe pas encore
    return db.pricingPeriod.findUniqueOrThrow({
      where: { id: periodId },
    });
    // return db.pricingPeriod.update({
    //   where: { id: periodId },
    //   data: { restorationType },
    // });
  }

  async deleteMealSubPeriodOverride(
    id: string
  ): Promise<MealSubPeriodOverride> {
    return db.mealSubPeriodOverride.delete({
      where: { id },
    });
  }

  async upsertMealSubPeriodOverride(data: UpsertMealSubPeriodOverrideInput) {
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
        pricingSubPeriodId: data.pricingSubPeriodId,
      },
      create: {
        pricingPeriodId: data.pricingPeriodId,
        pricingSubPeriodId: data.pricingSubPeriodId,
        ageTypeId: data.ageTypeId,
        mealTypeId: data.mealTypeId,
        included: data.included,
        buyingPrice: data.buyingPrice,
        sellingPrice: data.sellingPrice,
      },
    });
  }
}
