import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { Prisma } from "@prisma/client";
import type { RoomType } from "@prisma/client";
import type { RoomPriceWithDetails } from "@/types/hostingPricingDetails";
import { RoomPrice, AgeType } from "@prisma/client";

export const getRoomTypesByHostingId = async (
  hostingId: string
): Promise<RoomType[]> => {
  return db.roomType.findMany({
    where: {
      hostingId,
    },
    orderBy: {
      name: "asc",
    },
  });
};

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
  organizationId: string,
  subPeriodId?: string
) => {
  // Requête de base pour les combinaisons
  const query = {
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
            minAge: Prisma.SortOrder.desc, // Trier par âge, adultes d'abord
          },
        },
      },
      roomTypes: {
        include: {
          roomType: true,
        },
      },
      RoomPrice: subPeriodId
        ? {
            where: {
              roomTypeId,
              subPeriodId,
            },
          }
        : true,
    },
    orderBy: {
      createdAt: Prisma.SortOrder.desc,
    },
  };

  return db.ageTypeCombination.findMany(query);
};

export const getRoomPricesForPeriodAndRoomTypes = async (
  periodId: string,
  roomTypeIds: string[]
) => {
  if (roomTypeIds.length === 0) {
    return [];
  }
  return db.roomPrice.findMany({
    where: {
      periodId,
      roomTypeId: { in: roomTypeIds },
    },
  });
};

export const getDetailedRoomPricesForPeriodAndRoomTypes = async (
  periodId: string,
  roomTypeIds: string[]
): Promise<RoomPriceWithDetails[]> => {
  if (roomTypeIds.length === 0) {
    return [];
  }
  return db.roomPrice.findMany({
    where: {
      periodId,
      roomTypeId: { in: roomTypeIds },
    },
    include: {
      ageTypeCombination: {
        include: {
          ageTypes: {
            include: {
              ageType: true,
            },
          },
        },
      },
      ageType: true,
    },
  });
};

export class RoomPricingQueriesRepository {
  async findPricingDateByDateAndType(
    date: Date,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT",
    periodId?: string,
    subPeriodId?: string
  ) {
    return await db.pricingDate.findFirst({
      where: {
        date: date,
        pricingType: pricingType,
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
      },
    });
  }

  async getRoomTypes(hostingId: string): Promise<RoomType[]> {
    return await db.roomType.findMany({
      where: { hostingId },
      orderBy: { name: "asc" },
    });
  }

  async getRoomPrices(
    roomTypeId: string,
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE"
  ): Promise<RoomPrice[]> {
    return await db.roomPrice.findMany({
      where: {
        roomTypeId,
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
        ageTypeCombinationId: null, // on n'utilise pas pour l'instant
        pricingType,
      },
      include: {
        ageType: true,
      },
      orderBy: [{ ageTypeId: "asc" }, { position: "asc" }],
    });
  }

  async getRoomPricesForMultipleRooms(
    roomTypeIds: string[],
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE",
    pricingDateId?: string
  ): Promise<RoomPrice[]> {
    // Si aucun roomTypeId fourni, retourner un tableau vide
    if (!roomTypeIds || roomTypeIds.length === 0) {
      return [];
    }

    return await db.roomPrice.findMany({
      where: {
        roomTypeId: { in: roomTypeIds },
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
        ageTypeCombinationId: null,
        pricingType,
        pricingDateId: pricingDateId || null,
      },
      include: {
        ageType: true,
        roomType: true,
      },
      orderBy: [
        { roomTypeId: "asc" },
        { ageTypeId: "asc" },
        { position: "asc" },
      ],
    });
  }

  async getAgeTypes(hostingId: string): Promise<AgeType[]> {
    return await db.ageType.findMany({
      where: {
        isActive: true,
        hostings: {
          some: {
            hostingId,
          },
        },
      },
      orderBy: [{ baseType: "asc" }, { label: "asc" }],
    });
  }
}
