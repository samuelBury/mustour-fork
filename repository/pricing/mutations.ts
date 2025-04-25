import { db } from "@/lib/database/db";
import {
  PricingPeriodFormData,
  PricingSubPeriodFormData,
} from "@/types/hostingPricingPeriod";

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
      endDate: result.endDate.toISOString(),
      currency: result.currency,
      minStay: result.minStay,
      maxStay: result.maxStay,
      hostingId: result.hostingId || "",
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
      endDate: result.endDate.toISOString(),
      currency: result.currency,
      minStay: result.minStay,
      maxStay: result.maxStay,
      hostingId: result.hostingId || "",
    };
  },

  // Nouvelles méthodes pour les sous-périodes
  /**
   * Crée une nouvelle sous-période tarifaire
   */
  async createSubPeriod(
    data: PricingSubPeriodFormData
  ): Promise<PricingSubPeriodFormData> {
    const result = await db.pricingSubPeriod.create({
      data: {
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        periodType: data.periodType,
        pricingPeriodId: data.pricingPeriodId,
      },
    });

    return {
      id: result.id,
      startDate: result.startDate.toISOString(),
      endDate: result.endDate.toISOString(),
      periodType: result.periodType,
      pricingPeriodId: result.pricingPeriodId,
    };
  },

  /**
   * Met à jour une sous-période tarifaire existante
   */
  async updateSubPeriod(
    id: string,
    data: PricingSubPeriodFormData
  ): Promise<PricingSubPeriodFormData> {
    const result = await db.pricingSubPeriod.update({
      where: { id },
      data: {
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        periodType: data.periodType,
      },
    });

    return {
      id: result.id,
      startDate: result.startDate.toISOString(),
      endDate: result.endDate.toISOString(),
      periodType: result.periodType,
      pricingPeriodId: result.pricingPeriodId,
    };
  },

  /**
   * Supprime une sous-période tarifaire
   */
  async deleteSubPeriod(id: string): Promise<PricingSubPeriodFormData> {
    const result = await db.pricingSubPeriod.delete({
      where: { id },
    });

    return {
      id: result.id,
      startDate: result.startDate.toISOString(),
      endDate: result.endDate.toISOString(),
      periodType: result.periodType,
      pricingPeriodId: result.pricingPeriodId,
    };
  },
};
