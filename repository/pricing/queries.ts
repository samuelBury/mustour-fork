import { db } from "@/lib/database/db";
import { PricingPeriodFormData } from "@/types/hostingPricingPeriod";
import { PricingPeriod } from "@prisma/client";

export const pricingRepository = {
  async getPricingPeriodById(
    id: string
  ): Promise<PricingPeriodFormData | null> {
    const pricingPeriod = await db.pricingPeriod.findUnique({
      where: { id },
    });

    return pricingPeriod
      ? {
          id: pricingPeriod.id,
          name: pricingPeriod.name,
          startDate: pricingPeriod.startDate.toISOString(),
          endDate: pricingPeriod.endDate.toISOString(),
          currency: pricingPeriod.currency,
          minStay: pricingPeriod.minStay,
          maxStay: pricingPeriod.maxStay,
          hostingId: pricingPeriod.hostingId,
        }
      : null;
  },

  async getOverlappingPeriods(
    startDate: Date,
    endDate: Date,
    hostingId?: string,
    excludeId?: string
  ): Promise<PricingPeriodFormData[]> {
    const pricingPeriods = await db.pricingPeriod.findMany({
      where: {
        AND: [
          { startDate: { lte: endDate } },
          { endDate: { gte: startDate } },
          ...(hostingId ? [{ hostingId }] : []),
          ...(excludeId ? [{ id: { not: excludeId } }] : []),
        ],
      },
    });

    return pricingPeriods.map((period: PricingPeriod) => ({
      id: period.id,
      name: period.name,
      startDate: period.startDate.toISOString(),
      endDate: period.endDate.toISOString(),
      currency: period.currency,
      minStay: period.minStay,
      maxStay: period.maxStay,
      hostingId: period.hostingId,
    }));
  },

  async getPricingPeriodsByHostingId(
    hostingId: string
  ): Promise<PricingPeriodFormData[]> {
    const pricingPeriods = await db.pricingPeriod.findMany({
      where: {
        hostingId,
      },
      orderBy: {
        startDate: "asc",
      },
    });

    return pricingPeriods.map((period: PricingPeriod) => ({
      id: period.id,
      name: period.name,
      startDate: period.startDate.toISOString(),
      endDate: period.endDate.toISOString(),
      currency: period.currency,
      minStay: period.minStay,
      maxStay: period.maxStay,
      hostingId: period.hostingId,
    }));
  },
};
