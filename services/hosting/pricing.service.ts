import {
  PricingPeriodFormData,
  PricingPeriodWithOverlaps,
  PricingSubPeriodFormData,
  PricingSubPeriodWithOverlaps,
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

  // Nouvelles méthodes pour les sous-périodes

  /**
   * Vérifie si une sous-période est valide:
   * 1. Doit être comprise dans les dates de la période globale
   * 2. Ne doit pas chevaucher d'autres sous-périodes
   */
  async checkSubPeriodValidity(
    subPeriod: PricingSubPeriodFormData,
    excludeId?: string
  ): Promise<PricingSubPeriodWithOverlaps> {
    // 1. Vérifier que la sous-période est dans la période globale
    const parentPeriod = await this.getPricingPeriodById(
      subPeriod.pricingPeriodId
    );

    if (!parentPeriod) {
      throw new Error("La période parente n'existe pas");
    }

    const subStartDate = new Date(subPeriod.startDate);
    const subEndDate = new Date(subPeriod.endDate);
    const parentStartDate = new Date(parentPeriod.startDate);
    const parentEndDate = new Date(parentPeriod.endDate);

    if (subStartDate < parentStartDate || subEndDate > parentEndDate) {
      return {
        ...subPeriod,
        hasOverlaps: true,
        overlappingPeriods: [
          {
            id: parentPeriod.id as string,
            periodType: "parent_period",
          },
        ],
      };
    }

    // 2. Vérifier les chevauchements avec d'autres sous-périodes
    const overlappingSubPeriods =
      await pricingRepository.getOverlappingSubPeriods(
        subStartDate,
        subEndDate,
        subPeriod.pricingPeriodId,
        excludeId
      );

    return {
      ...subPeriod,
      hasOverlaps: overlappingSubPeriods.length > 0,
      overlappingPeriods: overlappingSubPeriods.map((p) => ({
        id: p.id as string,
        periodType: p.periodType,
      })),
    };
  },

  /**
   * Crée une nouvelle sous-période tarifaire
   */
  async createSubPeriod(
    subPeriodData: PricingSubPeriodFormData
  ): Promise<PricingSubPeriodFormData> {
    // Valider la sous-période avant création
    const validityCheck = await this.checkSubPeriodValidity(subPeriodData);

    if (validityCheck.hasOverlaps) {
      const isParentOverlap = validityCheck.overlappingPeriods?.some(
        (p: { periodType: string }) => p.periodType === "parent_period"
      );

      if (isParentOverlap) {
        throw new Error(
          `La sous-période doit être comprise dans les dates de la période principale`
        );
      } else {
        const overlapType = validityCheck.overlappingPeriods?.[0]?.periodType;
        throw new Error(
          `La sous-période chevauche une sous-période existante de type "${overlapType}"`
        );
      }
    }

    return pricingMutations.createSubPeriod(subPeriodData);
  },

  /**
   * Met à jour une sous-période tarifaire existante
   */
  async updateSubPeriod(
    id: string,
    subPeriodData: PricingSubPeriodFormData
  ): Promise<PricingSubPeriodFormData> {
    // Valider la sous-période avant mise à jour
    const validityCheck = await this.checkSubPeriodValidity(subPeriodData, id);

    if (validityCheck.hasOverlaps) {
      const isParentOverlap = validityCheck.overlappingPeriods?.some(
        (p: { periodType: string }) => p.periodType === "parent_period"
      );

      if (isParentOverlap) {
        throw new Error(
          `La sous-période doit être comprise dans les dates de la période principale`
        );
      } else {
        const overlapType = validityCheck.overlappingPeriods?.[0]?.periodType;
        throw new Error(
          `La sous-période chevauche une sous-période existante de type "${overlapType}"`
        );
      }
    }

    return pricingMutations.updateSubPeriod(id, subPeriodData);
  },

  /**
   * Récupère toutes les sous-périodes pour une période spécifique
   */
  getSubPeriodsByPeriodId(
    pricingPeriodId: string
  ): Promise<PricingSubPeriodFormData[]> {
    return pricingRepository.getSubPeriodsByPeriodId(pricingPeriodId);
  },

  /**
   * Récupère une sous-période par son ID
   */
  getSubPeriodById(id: string): Promise<PricingSubPeriodFormData | null> {
    return pricingRepository.getSubPeriodById(id);
  },

  /**
   * Supprime une sous-période tarifaire
   */
  deleteSubPeriod(id: string): Promise<PricingSubPeriodFormData> {
    return pricingMutations.deleteSubPeriod(id);
  },
};
