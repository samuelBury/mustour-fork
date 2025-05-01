import { db } from "@/lib/database/db";
import {
  MealType,
  MealDefault,
  MealSubPeriodOverride,
  MealRoomOverride,
} from "@prisma/client";

// Type pour la création ou la mise à jour des repas par défaut
export interface MealDefaultCreateInput {
  pricingPeriodId: string;
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

export interface MealDefaultWithRelations extends MealDefault {
  mealType: MealType;
  ageType: {
    id: string;
    label: string;
  };
}

export class MealRepository {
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

  // Récupération des surcharges au niveau sous-période
  async getMealSubPeriodOverrides(
    subPeriodId: string
  ): Promise<MealSubPeriodOverride[]> {
    return db.mealSubPeriodOverride.findMany({
      where: { subPeriodId },
      include: {
        mealType: true,
        ageType: true,
      },
    });
  }

  // Récupération des surcharges au niveau chambre
  async getMealRoomOverrides(roomPriceId: string): Promise<MealRoomOverride[]> {
    return db.mealRoomOverride.findMany({
      where: { roomPriceId },
      include: {
        mealType: true,
      },
    });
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
}
