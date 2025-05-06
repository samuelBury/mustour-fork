// repository/room-pricing/mutations.ts
import { Prisma, RoomPrice, AgeType, AgeTypeCombination } from "@prisma/client";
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
              iconClass: true,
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
          iconClass: "",
          outsideParentRoom: false,
        };
        const combinationData = rp.ageTypeCombination || { name: "" };
        return {
          ...rp,
          ageTypeLabel: ageTypeData.label,
          ageTypeIconClass: ageTypeData.iconClass,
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
