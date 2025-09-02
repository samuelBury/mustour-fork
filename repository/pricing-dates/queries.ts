import { db } from "@/lib/database/db";
import { PricingType } from "@prisma/client";

export const getPricingDates = async (
  periodId: string,
  subPeriodId: string | null,
  pricingType: PricingType
) => {
  return await db.pricingDate.findMany({
    where: {
      periodId,
      subPeriodId: subPeriodId || null,
      pricingType,
    },
    include: {
      roomAvailabilities: {
        select: {
          id: true,
          roomTypeId: true,
          quantity: true,
        },
      },
    },
    orderBy: {
      date: "asc",
    },
  });
};

export const getPricingDateWithRooms = async (
  pricingDateId: string
) => {
  return await db.pricingDate.findUnique({
    where: {
      id: pricingDateId,
    },
    include: {
      roomAvailabilities: {
        include: {
          roomType: {
            select: {
              id: true,
              name: true,
              totalRooms: true,
            },
          },
        },
      },
    },
  });
};

export const getPricingDateByDate = async (
  date: Date,
  periodId: string,
  subPeriodId: string | null,
  pricingType: PricingType
) => {
  return await db.pricingDate.findFirst({
    where: {
      date,
      periodId,
      subPeriodId: subPeriodId || null,
      pricingType,
    },
    include: {
      roomAvailabilities: true,
    },
  });
};