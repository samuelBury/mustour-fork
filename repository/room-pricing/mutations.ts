import { Prisma, RoomPrice, AgeType, AgeTypeCombination } from "@prisma/client";
import { db } from "@/lib/database/db";

export interface SavePricesInput {
  roomTypeId: string;
  subPeriodId: string;
  ageTypeCombinationId: string;
  prices: Array<{
    ageTypeId: string;
    position: number;
    purchasePrice: number;
    sellingPrice: number;
  }>;
}

export const savePrices = async (input: SavePricesInput) => {
  const { roomTypeId, subPeriodId, ageTypeCombinationId, prices } = input;

  return db.$transaction(async (tx) => {
    try {
      // 1. Récupérer les prix existants
      const existingPrices = await tx.roomPrice.findMany({
        where: { roomTypeId, subPeriodId, ageTypeCombinationId },
      });

      // 2. Mettre à jour ou créer les prix
      for (const price of prices) {
        const { ageTypeId, position, purchasePrice, sellingPrice } = price;

        const existingPrice = existingPrices.find(
          (p) => p.ageTypeId === ageTypeId && p.position === position
        );

        if (existingPrice) {
          // Mettre à jour le prix existant
          await tx.roomPrice.update({
            where: { id: existingPrice.id },
            data: { purchasePrice, sellingPrice },
          });
        } else {
          // Créer un nouveau prix
          await tx.roomPrice.create({
            data: {
              roomTypeId,
              subPeriodId,
              ageTypeCombinationId,
              ageTypeId,
              position,
              purchasePrice,
              sellingPrice,
            },
          });
        }
      }

      // 3. Recharger les prix avec les infos liées
      const rows = await tx.roomPrice.findMany({
        where: { roomTypeId, subPeriodId, ageTypeCombinationId },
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

      // 4. Aplatir la structure pour correspondre à votre shape d'origine
      return rows.map(
        (
          rp: RoomPrice & {
            ageType: AgeType;
            ageTypeCombination: AgeTypeCombination;
          }
        ) => ({
          ...rp,
          ageTypeLabel: rp.ageType.label,
          ageTypeIconClass: rp.ageType.iconClass,
          ageTypeOutsideParentRoom: rp.ageType.outsideParentRoom,
          combinationName: rp.ageTypeCombination.name,
        })
      );
    } catch (error) {
      // Gestion de la contrainte d'unicité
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
