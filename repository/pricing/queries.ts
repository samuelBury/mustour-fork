import { db } from "@/lib/database/db";
import {
  PricingPeriodFormData,
  PricingSubPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { PricingPeriod, PricingSubPeriod } from "@prisma/client";

export const pricingRepository = {
  async getPricingPeriodById(
    id: string
  ): Promise<PricingPeriodFormData | null> {
    const pricingPeriod = await db.pricingPeriod.findUnique({
      where: { id },
      include: {
        documents: true,
      },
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
          documents: pricingPeriod.documents?.map((doc) => ({
            id: doc.id,
            name: doc.fileName,
            size: doc.fileSize,
            type: doc.mimeType,
            url: doc.fileUrl,
          })),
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
      include: {
        documents: true,
      },
    });

    return pricingPeriods.map((period) => ({
      id: period.id,
      name: period.name,
      startDate: period.startDate.toISOString(),
      endDate: period.endDate.toISOString(),
      currency: period.currency,
      minStay: period.minStay,
      maxStay: period.maxStay,
      hostingId: period.hostingId,
      documents: period.documents?.map((doc) => ({
        id: doc.id,
        name: doc.fileName,
        size: doc.fileSize,
        type: doc.mimeType,
        url: doc.fileUrl,
      })),
    }));
  },

  // Nouvelles méthodes pour les sous-périodes
  async getSubPeriodsByPeriodId(
    pricingPeriodId: string
  ): Promise<PricingSubPeriodFormData[]> {
    const subPeriods = await db.pricingSubPeriod.findMany({
      where: {
        pricingPeriodId,
      },
      orderBy: {
        startDate: "asc",
      },
    });

    return subPeriods.map((subPeriod: PricingSubPeriod) => ({
      id: subPeriod.id,
      startDate: subPeriod.startDate.toISOString(),
      endDate: subPeriod.endDate.toISOString(),
      periodType: subPeriod.periodType,
      pricingPeriodId: subPeriod.pricingPeriodId,
    }));
  },

  async getSubPeriodById(id: string): Promise<PricingSubPeriodFormData | null> {
    const subPeriod = await db.pricingSubPeriod.findUnique({
      where: { id },
    });

    return subPeriod
      ? {
          id: subPeriod.id,
          startDate: subPeriod.startDate.toISOString(),
          endDate: subPeriod.endDate.toISOString(),
          periodType: subPeriod.periodType,
          pricingPeriodId: subPeriod.pricingPeriodId,
        }
      : null;
  },

  async getOverlappingSubPeriods(
    startDate: Date,
    endDate: Date,
    pricingPeriodId: string,
    excludeId?: string
  ): Promise<PricingSubPeriodFormData[]> {
    const subPeriods = await db.pricingSubPeriod.findMany({
      where: {
        AND: [
          { startDate: { lte: endDate } },
          { endDate: { gte: startDate } },
          { pricingPeriodId },
          ...(excludeId ? [{ id: { not: excludeId } }] : []),
        ],
      },
    });

    return subPeriods.map((subPeriod: PricingSubPeriod) => ({
      id: subPeriod.id,
      startDate: subPeriod.startDate.toISOString(),
      endDate: subPeriod.endDate.toISOString(),
      periodType: subPeriod.periodType,
      pricingPeriodId: subPeriod.pricingPeriodId,
    }));
  },
};
