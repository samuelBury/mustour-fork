// repository/room-pricing/mutations.ts
import { Prisma } from "@prisma/client";
import type { RoomPrice } from "@prisma/client";
import { MutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db"; // Assurez-vous que c'est votre instance Prisma client renommée

export interface SavePricesBaseInput {
  roomTypeId: string;
  ageTypeCombinationId: string;
  prices: Array<{
    ageTypeId: string;
    position: number;
    purchasePrice: number;
    sellingPrice: number;
  }>;
}

// Soit periodId est fourni, soit subPeriodId, mais pas les deux.
export type SavePricesInput = SavePricesBaseInput &
  (
    | { periodId: string; subPeriodId?: never }
    | { subPeriodId: string; periodId?: never }
  );

export const savePrices = async (input: SavePricesInput) => {
  const { roomTypeId, ageTypeCombinationId, prices, periodId, subPeriodId } =
    input;

  if (!periodId && !subPeriodId) {
    throw new Error("Either periodId or subPeriodId must be provided.");
  }
  if (periodId && subPeriodId) {
    throw new Error("Provide either periodId or subPeriodId, not both.");
  }

  return db.$transaction(async (tx) => {
    try {
      const whereClauseBase = {
        roomTypeId,
        ageTypeCombinationId,
      };

      const whereClause = periodId
        ? { ...whereClauseBase, periodId, subPeriodId: null }
        : { ...whereClauseBase, subPeriodId };

      const createDataCommon = {
        roomTypeId,
        ageTypeCombinationId,
        ...(periodId && { periodId, subPeriodId: null }), // subPeriodId est null si periodId est fourni
        ...(subPeriodId && { subPeriodId }), // periodId sera undefined si subPeriodId est fourni
      };

      // 1. Récupérer les prix existants
      const existingPrices = await tx.roomPrice.findMany({
        where: whereClause,
      });

      // 2. Mettre à jour ou créer les prix
      const upsertPromises = prices.map((price) => {
        const { ageTypeId, position, purchasePrice, sellingPrice } = price;
        const existingPrice = existingPrices.find(
          (p) => p.ageTypeId === ageTypeId && p.position === position
        );

        if (existingPrice) {
          return tx.roomPrice.update({
            where: { id: existingPrice.id },
            data: { purchasePrice, sellingPrice },
          });
        } else {
          return tx.roomPrice.create({
            data: {
              ...createDataCommon,
              ageTypeId,
              position,
              purchasePrice,
              sellingPrice,
            },
          });
        }
      });

      await Promise.all(upsertPromises);

      // 3. Recharger les prix avec les infos liées
      const rows = await tx.roomPrice.findMany({
        where: whereClause,
        orderBy: [{ ageTypeId: "asc" }, { position: "asc" }],
        include: {
          ageType: {
            select: {
              label: true,
              iconPath: true,
              outsideParentRoom: true,
            },
          },
          ageTypeCombination: {
            select: {
              name: true,
            },
          },
        },
      });

      // 4. Aplatir la structure
      return rows.map((rp) => {
        // Pour éviter l'erreur si ageType ou ageTypeCombination est null (ne devrait pas arriver avec l'include)
        const ageTypeData = rp.ageType || {
          label: "",
          iconPath: "",
          outsideParentRoom: false,
        };
        const combinationData = rp.ageTypeCombination || { name: "" };
        return {
          ...rp,
          ageTypeLabel: ageTypeData.label,
          ageTypeIconPath: ageTypeData.iconPath,
          ageTypeOutsideParentRoom: ageTypeData.outsideParentRoom,
          combinationName: combinationData.name,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new Error(
          "Une entrée avec ces paramètres existe déjà. Veuillez vérifier les positions des prix."
        );
      }
      throw error;
    }
  });
};

export interface RoomPriceMutationData {
  roomTypeId: string;
  ageTypeId: string;
  position: number;
  sellingPrice: number;
  basePrice?: number;
  minPrice?: number;
  periodId?: string;
  subPeriodId?: string;
  pricingType?: "PURCHASE" | "SALE" | "ALLOTMENT";
  pricingDateId?: string;
  singleRoomSupplement?: number;
  singleRoomFixedSupplement?: number;
}

export interface RoomBasePricingData {
  roomTypeId: string;
  basePrice: number;
  minimumPrice: number;
}

export class RoomPricingMutationsRepository {
  constructor() {}

  async findOrCreatePricingDate(params: {
    date: Date;
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT";
    periodId?: string;
    subPeriodId?: string;
  }) {
    const { date, pricingType, periodId, subPeriodId } = params;

    // D'abord chercher si elle existe déjà
    const existingPricingDate = await db.pricingDate.findFirst({
      where: {
        date: date,
        pricingType: pricingType,
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
      },
    });

    if (existingPricingDate) {
      return existingPricingDate;
    }

    // Sinon la créer
    return await db.pricingDate.create({
      data: {
        date: date,
        pricingType: pricingType,
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
      },
    });
  }

  async createRoomPrices(
    roomPrices: RoomPriceMutationData[],
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE",
    pricingDateId?: string
  ): Promise<void> {
    if (roomPrices.length === 0) return;

    await db.$transaction(async (tx) => {
      const createPromises = roomPrices.map((price) =>
        tx.roomPrice.create({
          data: {
            roomTypeId: price.roomTypeId,
            ageTypeId: price.ageTypeId,
            position: price.position,
            sellingPrice: price.sellingPrice,
            basePrice: price.basePrice || null,
            minPrice: price.minPrice || null,
            purchasePrice: 0,
            periodId: periodId || null,
            subPeriodId: subPeriodId || null,
            ageTypeCombinationId: null,
            pricingType: price.pricingType || pricingType,
            pricingDateId: price.pricingDateId || pricingDateId || null,
            singleRoomSupplement: price.singleRoomSupplement ?? null,
            singleRoomFixedSupplement: price.singleRoomFixedSupplement ?? null,
          },
        })
      );

      await Promise.all(createPromises);
    });
  }

  async updateRoomPrices(
    updates: Array<{
      id: string;
      sellingPrice: number;
      basePrice?: number;
      minPrice?: number;
      singleRoomSupplement?: number;
      singleRoomFixedSupplement?: number;
    }>
  ): Promise<void> {
    if (updates.length === 0) return;

    await db.$transaction(async (tx) => {
      const updatePromises = updates.map((update) =>
        tx.roomPrice.update({
          where: { id: update.id },
          data: {
            sellingPrice: update.sellingPrice,
            basePrice: update.basePrice || null,
            minPrice: update.minPrice || null,
            singleRoomSupplement: update.singleRoomSupplement ?? null,
            singleRoomFixedSupplement: update.singleRoomFixedSupplement ?? null,
          },
        })
      );

      await Promise.all(updatePromises);
    });
  }

  async deleteRoomPricesByIds(priceIds: string[]): Promise<void> {
    if (priceIds.length === 0) return;

    await db.roomPrice.deleteMany({
      where: {
        id: {
          in: priceIds,
        },
      },
    });
  }

  async saveRoomPricingDifferential(
    newRoomPrices: RoomPriceMutationData[],
    existingRoomPrices: RoomPrice[],
    periodId?: string,
    subPeriodId?: string,
    pricingType?: "PURCHASE" | "SALE" | "ALLOTMENT"
  ): Promise<void> {
    // Créer un map des prix existants pour comparaison
    const existingMap = new Map(
      existingRoomPrices.map((price) => [
        `${price.roomTypeId}-${price.ageTypeId}-${price.position}`,
        price,
      ])
    );

    // Créer un map des nouveaux prix
    const newMap = new Map(
      newRoomPrices.map((price) => [
        `${price.roomTypeId}-${price.ageTypeId}-${price.position}`,
        price,
      ])
    );

    // 1. Identifier les prix à supprimer (existants mais plus dans les nouveaux)
    const priceIdsToDelete = [];
    for (const [key, existingPrice] of existingMap) {
      if (!newMap.has(key)) {
        priceIdsToDelete.push(existingPrice.id);
      }
    }

    // 2. Identifier les prix à créer
    const pricesToCreate = [];
    for (const [key, newPrice] of newMap) {
      const existingPrice = existingMap.get(key);
      if (!existingPrice) {
        pricesToCreate.push(newPrice);
      }
    }

    // 3. Identifier les prix à mettre à jour
    const pricesToUpdate = [];
    for (const [key, newPrice] of newMap) {
      const existingPrice = existingMap.get(key);
      if (
        existingPrice &&
        (existingPrice.sellingPrice !== newPrice.sellingPrice ||
          existingPrice.basePrice !== newPrice.basePrice ||
          existingPrice.minPrice !== newPrice.minPrice ||
          existingPrice.singleRoomSupplement !== newPrice.singleRoomSupplement ||
          existingPrice.singleRoomFixedSupplement !== newPrice.singleRoomFixedSupplement)
      ) {
        pricesToUpdate.push({
          id: existingPrice.id,
          sellingPrice: newPrice.sellingPrice,
          basePrice: newPrice.basePrice,
          minPrice: newPrice.minPrice,
          singleRoomSupplement: newPrice.singleRoomSupplement,
          singleRoomFixedSupplement: newPrice.singleRoomFixedSupplement,
        });
      }
    }

    // Exécuter les opérations
    await this.deleteRoomPricesByIds(priceIdsToDelete);
    await this.createRoomPrices(
      pricesToCreate,
      periodId,
      subPeriodId,
      pricingType || "SALE"
    );
    await this.updateRoomPrices(pricesToUpdate);
  }

  async deleteRoomPrices(
    roomTypeId: string,
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE"
  ): Promise<void> {
    await db.roomPrice.deleteMany({
      where: {
        roomTypeId,
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
        ageTypeCombinationId: null,
        pricingType,
      },
    });
  }
}
