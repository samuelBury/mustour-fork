import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

/**
 * Récupère les prix pour un type de chambre et une sous-période
 */
export const getPricesByRoomTypeAndSubPeriod = async (
  roomTypeId: string,
  subPeriodId: string
) => {
  const prices = await db.roomPrice.findMany({
    where: {
      roomTypeId,
      subPeriodId,
    },
    include: {
      ageType: true,
      ageTypeCombination: true,
    },
  });

  return prices;
};

/**
 * Vérifie que le type de chambre appartient à l'organisation de l'utilisateur
 */
export const verifyRoomTypeOwnership = async (roomTypeId: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  return db.roomType.findFirst({
    where: {
      id: roomTypeId,
      hosting: {
        organizationId,
      },
    },
    include: {
      hosting: true,
    },
  });
};

/**
 * Récupère les combinaisons compatibles avec un type de chambre
 */
export const getCompatibleCombinations = async (
  roomTypeId: string,
  organizationId: string
) => {
  return db.ageTypeCombination.findMany({
    where: {
      organizationId,
      roomTypes: {
        some: {
          roomTypeId,
        },
      },
      isActive: true,
    },
    include: {
      ageTypes: {
        include: {
          ageType: true,
        },
        orderBy: {
          ageType: {
            minAge: "desc", // Trier par âge, adultes d'abord
          },
        },
      },
      roomTypes: {
        include: {
          roomType: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};
