import {
  PricingPeriodFormData,
  PricingPeriodWithOverlaps,
} from "@/types/hostingPricingPeriod";
import { pricingRepository } from "@/repository/pricing/queries";
import { pricingMutations } from "@/repository/pricing/mutations";

/**
 * Service pour gérer les périodes tarifaires
 */
export const pricingService = {
  /**
   * Vérifie si une période chevauche des périodes existantes
   */
  async checkPeriodOverlaps(
    period: PricingPeriodFormData,
    excludeId?: string
  ): Promise<PricingPeriodWithOverlaps> {
    // Si l'ID d'hébergement est défini, récupérer uniquement les périodes pour cet hébergement
    // Sinon, récupérer toutes les périodes (cas très rare)
    const existingPeriods =
      await pricingRepository.getPricingPeriodsByHostingId(period.hostingId);

    // Convertir les dates de la période à vérifier
    const startDate = new Date(period.startDate);
    const endDate = new Date(period.endDate);

    // Filtrer les périodes qui pourraient se chevaucher
    const overlappingPeriods = existingPeriods.filter((existingPeriod) => {
      // Exclure la période en cours d'édition si un ID est fourni
      if (excludeId && existingPeriod.id === excludeId) {
        return false;
      }

      const existingStartDate = new Date(existingPeriod.startDate);
      const existingEndDate = new Date(existingPeriod.endDate);

      // Vérifier s'il y a chevauchement
      // (début1 <= fin2) && (fin1 >= début2)
      return startDate <= existingEndDate && endDate >= existingStartDate;
    });

    return {
      ...period,
      hasOverlaps: overlappingPeriods.length > 0,
      overlappingPeriods: overlappingPeriods.map((p) => ({
        id: p.id as string,
        name: p.name,
      })),
    };
  },

  /**
   * Vérification directe des chevauchements basée sur les dates (sans utiliser getAllPeriods)
   */
  async checkOverlapping(
    periodData: PricingPeriodFormData,
    excludeId?: string
  ): Promise<boolean> {
    const startDate = new Date(periodData.startDate);
    const endDate = new Date(periodData.endDate);

    const overlappingPeriods = await pricingRepository.getOverlappingPeriods(
      startDate,
      endDate,
      periodData.hostingId,
      excludeId
    );

    return overlappingPeriods.length > 0;
  },

  /**
   * Crée une nouvelle période tarifaire
   */
  async createPricingPeriod(
    periodData: PricingPeriodFormData
  ): Promise<PricingPeriodFormData> {
    // Vérifier les chevauchements avant création
    const hasOverlaps = await this.checkOverlapping(periodData);

    if (hasOverlaps) {
      // Récupérer les détails des périodes qui se chevauchent pour le message d'erreur
      const startDate = new Date(periodData.startDate);
      const endDate = new Date(periodData.endDate);
      const overlappingPeriods = await pricingRepository.getOverlappingPeriods(
        startDate,
        endDate,
        periodData.hostingId
      );

      throw new Error(
        `La période du ${new Date(
          periodData.startDate
        ).toLocaleDateString()} au ${new Date(
          periodData.endDate
        ).toLocaleDateString()} ` +
          `chevauche une période existante (${overlappingPeriods[0].name})`
      );
    }

    return pricingMutations.createPricingPeriod(periodData);
  },

  /**
   * Met à jour une période tarifaire existante
   */
  async updatePricingPeriod(
    id: string,
    periodData: PricingPeriodFormData
  ): Promise<PricingPeriodFormData> {
    // Vérifier les chevauchements avant mise à jour, en excluant la période en cours d'édition
    const hasOverlaps = await this.checkOverlapping(periodData, id);

    if (hasOverlaps) {
      // Récupérer les détails des périodes qui se chevauchent pour le message d'erreur
      const startDate = new Date(periodData.startDate);
      const endDate = new Date(periodData.endDate);
      const overlappingPeriods = await pricingRepository.getOverlappingPeriods(
        startDate,
        endDate,
        periodData.hostingId,
        id
      );

      throw new Error(
        `La période du ${new Date(
          periodData.startDate
        ).toLocaleDateString()} au ${new Date(
          periodData.endDate
        ).toLocaleDateString()} ` +
          `chevauche une période existante (${overlappingPeriods[0].name})`
      );
    }

    return pricingMutations.updatePricingPeriod(id, periodData);
  },

  /**
   * Récupère une période tarifaire par son ID
   */
  getPricingPeriodById(id: string): Promise<PricingPeriodFormData | null> {
    return pricingRepository.getPricingPeriodById(id);
  },

  /**
   * Récupère toutes les périodes tarifaires pour un hébergement spécifique
   */
  getPricingPeriodsByHostingId(
    hostingId: string
  ): Promise<PricingPeriodFormData[]> {
    return pricingRepository.getPricingPeriodsByHostingId(hostingId);
  },
};
