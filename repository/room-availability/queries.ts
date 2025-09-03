import { db } from "@/lib/database/db";
import { PricingType } from "@prisma/client";

export const getRoomAvailabilitiesByPeriod = async (
  periodId: string,
  pricingType?: PricingType
) => {
  return await db.roomAvailability.findMany({
    where: {
      periodId,
      subPeriodId: null,
      ...(pricingType && { pricingType }),
    },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          adults: true,
          children: true,
          maxOccupancy: true,
          photo: true,
        },
      },
    },
    orderBy: {
      roomType: {
        name: "asc",
      },
    },
  });
};

export const getRoomAvailabilitiesBySubPeriod = async (
  subPeriodId: string,
  pricingType?: PricingType
) => {
  return await db.roomAvailability.findMany({
    where: {
      subPeriodId,
      ...(pricingType && { pricingType }),
    },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          adults: true,
          children: true,
          maxOccupancy: true,
          photo: true,
        },
      },
    },
    orderBy: {
      roomType: {
        name: "asc",
      },
    },
  });
};

export const getRoomAvailabilitiesByPeriodAndType = async (
  periodId: string | null,
  subPeriodId: string | null,
  pricingTypes: PricingType[],
  pricingDateId?: string | null
) => {
  return await db.roomAvailability.findMany({
    where: {
      periodId,
      subPeriodId,
      pricingType: {
        in: pricingTypes,
      },
      ...(pricingDateId && { pricingDateId }),
    },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          adults: true,
          children: true,
          maxOccupancy: true,
          photo: true,
          totalRooms: true,
        },
      },
    },
    orderBy: {
      roomType: {
        name: "asc",
      },
    },
  });
};

// export const getRoomAvailability = async (
//   periodId: string | null,
//   subPeriodId: string | null,
//   roomTypeId: string,
//   pricingType: PricingType
// ) => {
//   return await db.roomAvailability.findUnique({
//     where: {
//       periodId_subPeriodId_roomTypeId_pricingType_allotmentCompanyId: {
//         periodId: periodId || null,
//         subPeriodId: subPeriodId || null,
//         roomTypeId,
//         pricingType,
//         allotmentCompanyId: null,
//       },
//     },
//   });
// };

export const checkRoomAvailabilityExists = async (
  periodId: string | null,
  subPeriodId: string | null,
  pricingType: PricingType
) => {
  const count = await db.roomAvailability.count({
    where: {
      periodId,
      subPeriodId,
      pricingType,
    },
  });
  return count > 0;
};

export const getAvailableRoomTypesByHosting = async (
  hostingId: string,
  periodId: string | null,
  subPeriodId: string | null,
  pricingType: PricingType,
  pricingDateId?: string | null
) => {
  // For PURCHASE/ALLOTMENT, we need to filter by pricingDateId
  // For SALE, pricingDateId should always be null
  const shouldFilterByDate =
    pricingType === PricingType.PURCHASE ||
    pricingType === PricingType.ALLOTMENT;

  const roomTypes = await db.roomType.findMany({
    where: {
      hostingId,
    },
    select: {
      id: true,
      name: true,
      adults: true,
      children: true,
      maxOccupancy: true,
      totalRooms: true,
      photo: true,
      RoomAvailability: {
        where: {
          periodId,
          subPeriodId,
          pricingType,
          // For PURCHASE/ALLOTMENT: always filter by pricingDateId (even if null)
          // For SALE: don't filter by pricingDateId
          ...(shouldFilterByDate ? { pricingDateId } : {}),
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return roomTypes.map((roomType) => ({
    id: roomType.id,
    name: roomType.name,
    adults: roomType.adults,
    children: roomType.children,
    maxOccupancy: roomType.maxOccupancy,
    totalRooms: roomType.totalRooms,
    photo: roomType.photo,
    availability: roomType.RoomAvailability[0] || null,
  }));
};

/**
 * Récupère les disponibilités pour une date spécifique
 */
export const getRoomAvailabilitiesByPricingDate = async (
  pricingDateId: string
) => {
  return await db.roomAvailability.findMany({
    where: {
      pricingDateId,
    },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          adults: true,
          children: true,
          maxOccupancy: true,
          photo: true,
          totalRooms: true,
        },
      },
      pricingDate: {
        select: {
          id: true,
          date: true,
          pricingType: true,
        },
      },
    },
    orderBy: {
      roomType: {
        name: "asc",
      },
    },
  });
};

/**
 * Récupère les disponibilités par date (via la date elle-même, pas l'ID)
 */
export const getRoomAvailabilitiesByDate = async (
  date: Date,
  periodId: string | null,
  subPeriodId: string | null,
  pricingType: PricingType
) => {
  // D'abord trouver la PricingDate
  const pricingDate = await db.pricingDate.findFirst({
    where: {
      date,
      periodId,
      subPeriodId,
      pricingType,
    },
    include: {
      roomAvailabilities: {
        include: {
          roomType: true,
        },
      },
    },
  });

  return pricingDate?.roomAvailabilities || [];
};
