import {
  PricingPeriodFormData,
  PricingSubPeriodFormData,
  PricingSubPeriodWithOverlaps,
  OverlapCheckResult,
  periodTypeOptions,
} from "@/types/hostingPricingPeriod";
import { pricingRepository } from "@/repository/pricing/queries";
import { pricingMutations } from "@/repository/pricing/mutations";
import { documentService } from "@/lib/services/documentService";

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
  ): Promise<OverlapCheckResult> {
    const existingPeriods =
      await pricingRepository.getPricingPeriodsByHostingId(period.hostingId);

    const startDate = new Date(period.startDate);
    const endDate = new Date(period.endDate);

    const overlappingPeriods = existingPeriods.filter((existingPeriod) => {
      if (excludeId && existingPeriod.id === excludeId) {
        return false;
      }

      const existingStartDate = new Date(existingPeriod.startDate);
      const existingEndDate = new Date(existingPeriod.endDate);

      return startDate <= existingEndDate && endDate >= existingStartDate;
    });

    return {
      hasOverlaps: overlappingPeriods.length > 0,
      overlappingPeriods: overlappingPeriods.map((p) => ({
        id: p.id as string,
        name: p.name,
        startDate: p.startDate,
        endDate: p.endDate,
      })),
    };
  },

  /**
   * Crée une nouvelle période tarifaire
   */
  async createPricingPeriod(
    periodData: PricingPeriodFormData,
    forceOverlap: boolean = false
  ): Promise<PricingPeriodFormData> {
    if (!forceOverlap) {
      const overlapCheck = await this.checkPeriodOverlaps(periodData);
      if (overlapCheck.hasOverlaps) {
        throw new Error(
          JSON.stringify({
            type: "OVERLAP_CONFIRMATION_NEEDED",
            overlaps: overlapCheck.overlappingPeriods,
          })
        );
      }
    }

    const createdPeriod = await pricingMutations.createPricingPeriod(
      periodData
    );

    // Gérer l'upload des documents après création de la période
    if (periodData.documents?.length && createdPeriod.id) {
      await documentService.uploadDocuments(
        periodData.documents,
        createdPeriod.id,
        "pricingPeriod"
      );
    }

    return createdPeriod;
  },

  /**
   * Met à jour une période tarifaire existante
   */
  async updatePricingPeriod(
    id: string,
    periodData: PricingPeriodFormData,
    forceOverlap: boolean = false
  ): Promise<PricingPeriodFormData> {
    if (!forceOverlap) {
      const overlapCheck = await this.checkPeriodOverlaps(periodData, id);
      if (overlapCheck.hasOverlaps) {
        throw new Error(
          JSON.stringify({
            type: "OVERLAP_CONFIRMATION_NEEDED",
            overlaps: overlapCheck.overlappingPeriods,
          })
        );
      }
    }

    const updatedPeriod = await pricingMutations.updatePricingPeriod(
      id,
      periodData
    );

    // Gérer la suppression des documents
    if (periodData.documentsToDelete?.length) {
      await documentService.deleteDocuments(
        periodData.documentsToDelete,
        "pricingPeriod"
      );
    }

    // Gérer l'upload des nouveaux documents
    if (periodData.documents?.length) {
      await documentService.uploadDocuments(
        periodData.documents,
        id,
        "pricingPeriod"
      );
    }

    return updatedPeriod;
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
   * 2. Retourne les chevauchements avec d'autres sous-périodes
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
        const formattedType =
          periodTypeOptions.find((opt) => opt.value === overlapType)?.label ||
          overlapType;
        throw new Error(
          `La sous-période chevauche une sous-période existante (${formattedType})`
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
        const formattedType =
          periodTypeOptions.find((opt) => opt.value === overlapType)?.label ||
          overlapType;
        throw new Error(
          `La sous-période chevauche une sous-période existante (${formattedType})`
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
