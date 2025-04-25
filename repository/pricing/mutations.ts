import { db } from "@/lib/database/db";
import { PricingPeriodFormData } from "@/types/hostingPricingPeriod";

export const pricingMutations = {
  async createPricingPeriod(
    data: PricingPeriodFormData
  ): Promise<PricingPeriodFormData> {
    const result = await db.pricingPeriod.create({
      data: {
        name: data.name,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        currency: data.currency,
        minStay: data.minStay,
        maxStay: data.maxStay,
        hostingId: data.hostingId,
      },
    });

    return {
      id: result.id,
      name: result.name,
      startDate: result.startDate.toISOString(),
      endDate: result.endDate.toISOString(),
      currency: result.currency,
      minStay: result.minStay,
      maxStay: result.maxStay,
      hostingId: result.hostingId || "",
    };
  },

  /**
   * Met à jour une période tarifaire existante
   */
  async updatePricingPeriod(
    id: string,
    data: PricingPeriodFormData
  ): Promise<PricingPeriodFormData> {
    const result = await db.pricingPeriod.update({
      where: { id },
      data: {
        name: data.name,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        currency: data.currency,
        minStay: data.minStay,
        maxStay: data.maxStay,
        hostingId: data.hostingId,
      },
    });

    return {
      id: result.id,
      name: result.name,
      startDate: result.startDate.toISOString(),
    };
  },

  /**
   * Supprime une période tarifaire
   */
  async deletePricingPeriod(id: string): Promise<PricingPeriodFormData> {
    const result = await db.pricingPeriod.delete({
      where: { id },
    });

    return {
      id: result.id,
      name: result.name,
      startDate: result.startDate.toISOString(),
    };
  },
};
