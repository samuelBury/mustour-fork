import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

/**
 * Récupère toutes les combinaisons de types d'âge pour un hébergement
 */
export const getCombinationsByHostingId = async (hostingId: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  return db.ageTypeCombination.findMany({
    where: {
      hostingId,
      organizationId,
    },
    include: {
      ageTypes: {
        include: {
          ageType: true,
        },
      },
      roomTypes: {
        include: {
          roomType: true,
        },
      },
      RoomPrice: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

/**
 * Récupère une combinaison spécifique par son ID
 */
export const getCombinationById = async (id: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  return db.ageTypeCombination.findUnique({
    where: {
      id,
      organizationId,
    },
    include: {
      ageTypes: {
        include: {
          ageType: true,
        },
      },
      roomTypes: {
        include: {
          roomType: true,
        },
      },
      RoomPrice: true,
    },
  });
};

export async function getPricesCombinationByPeriod(periodId: string) {
  // 1) fetch en une seule requête
  const period = await db.pricingPeriod.findUnique({
    where: { id: periodId },
    include: {
      RoomPrice: {
        include: {
          roomType: true,
          ageTypeCombination: {
            include: {
              ageTypes: {
                include: { ageType: true },
              },
            },
          },
          ageType: true,
        },
      },
    },
  });
  if (!period) return null;

  return period;
}
