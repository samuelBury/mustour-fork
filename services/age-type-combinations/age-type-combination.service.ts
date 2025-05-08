import {
  getCombinationsByHostingId as getCombinationsByHostingIdRepo,
  getCombinationById as getCombinationByIdRepo,
} from "@/repository/age-type-combinations/queries";
import {
  createCombination,
  updateCombination,
  deleteCombination,
  CreateCombinationInput,
} from "@/repository/age-type-combinations/mutations";
import { logger } from "@/utils/logger";
import { getRoomPricesForPeriodAndRoomTypes } from "@/repository/room-pricing/queries";
import { getCurrentUser } from "@/lib/lucia";
import type {
  CombinationWithPricedAgeTypes,
  PricedAgeTypeLink,
  BaseCombinationWithDetails,
} from "@/types/ageTypeCombination";

export class AgeTypeCombinationService {
  private async enrichCombinationsWithPrices(
    combinations: BaseCombinationWithDetails[],
    periodId?: string,
    selectedRoomTypeIds?: string[]
  ): Promise<CombinationWithPricedAgeTypes[]> {
    if (!periodId || !selectedRoomTypeIds || selectedRoomTypeIds.length === 0) {
      return combinations.map((combo) => ({
        ...combo,
        ageTypes: combo.ageTypes.map((at) => ({
          ...at,
          determinedPurchasePrice: 0,
          determinedSellingPrice: 0,
        })),
      }));
    }

    const user = await getCurrentUser();
    if (!user?.organizationId) {
      throw new Error("User or organization not found");
    }

    const roomPrices = await getRoomPricesForPeriodAndRoomTypes(
      periodId,
      selectedRoomTypeIds
    );

    const pricesMapByCombinationAndAgeType = new Map<
      string,
      Map<string, { purchasePrices: Set<number>; sellingPrices: Set<number> }>
    >();

    for (const rp of roomPrices) {
      if (!rp.ageTypeCombinationId || !rp.ageTypeId) continue;

      if (!pricesMapByCombinationAndAgeType.has(rp.ageTypeCombinationId)) {
        pricesMapByCombinationAndAgeType.set(
          rp.ageTypeCombinationId,
          new Map()
        );
      }
      const ageTypeMap = pricesMapByCombinationAndAgeType.get(
        rp.ageTypeCombinationId
      )!;

      if (!ageTypeMap.has(rp.ageTypeId)) {
        ageTypeMap.set(rp.ageTypeId, {
          purchasePrices: new Set(),
          sellingPrices: new Set(),
        });
      }
      const priceSets = ageTypeMap.get(rp.ageTypeId)!;
      priceSets.purchasePrices.add(rp.purchasePrice ?? 0);
      priceSets.sellingPrices.add(rp.sellingPrice ?? 0);
    }

    return combinations.map((combo) => {
      const enrichedAgeTypes: PricedAgeTypeLink[] = combo.ageTypes.map(
        (ageTypeLink) => {
          let finalPurchasePrice = 0;
          let finalSellingPrice = 0;

          const combinationPrices = pricesMapByCombinationAndAgeType.get(
            combo.id
          );
          if (combinationPrices) {
            const ageTypeSpecificPrices = combinationPrices.get(
              ageTypeLink.ageTypeId
            );
            if (ageTypeSpecificPrices) {
              if (ageTypeSpecificPrices.purchasePrices.size === 1) {
                finalPurchasePrice = ageTypeSpecificPrices.purchasePrices
                  .values()
                  .next().value;
              }
              if (ageTypeSpecificPrices.sellingPrices.size === 1) {
                finalSellingPrice = ageTypeSpecificPrices.sellingPrices
                  .values()
                  .next().value;
              }
            }
          }

          // Si l'un des prix est à zéro, mettre l'autre à zéro également
          if (finalPurchasePrice === 0 || finalSellingPrice === 0) {
            finalPurchasePrice = 0;
            finalSellingPrice = 0;
          }

          return {
            ...ageTypeLink,
            determinedPurchasePrice: finalPurchasePrice,
            determinedSellingPrice: finalSellingPrice,
          };
        }
      );
      return {
        ...combo,
        ageTypes: enrichedAgeTypes,
      };
    });
  }

  /**
   * Récupère toutes les combinaisons pour un hébergement
   */
  async getCombinationsByHostingId(
    hostingId: string,
    periodId?: string,
    selectedRoomTypeIds?: string[]
  ): Promise<CombinationWithPricedAgeTypes[]> {
    try {
      const combinations = await getCombinationsByHostingIdRepo(hostingId);
      return this.enrichCombinationsWithPrices(
        combinations,
        periodId,
        selectedRoomTypeIds
      );
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des combinaisons",
        context: { error, hostingId },
      }).error();
      throw error;
    }
  }

  /**
   * Récupère une combinaison par son ID
   */
  async getCombinationById(
    id: string,
    periodId?: string,
    selectedRoomTypeIds?: string[]
  ): Promise<CombinationWithPricedAgeTypes> {
    try {
      const combination = await getCombinationByIdRepo(id);
      if (!combination) {
        throw new Error("Combinaison non trouvée");
      }
      const enriched = await this.enrichCombinationsWithPrices(
        [combination],
        periodId,
        selectedRoomTypeIds
      );
      if (enriched.length === 0) {
        throw new Error(
          "Erreur lors de l'enrichissement de la combinaison avec les prix"
        );
      }
      return enriched[0];
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération de la combinaison",
        context: { error, id },
      }).error();
      throw error;
    }
  }

  /**
   * Crée une nouvelle combinaison
   */
  async createCombination(data: CreateCombinationInput) {
    try {
      // Validation des données
      if (!data.hostingId) {
        throw new Error("L'ID de l'hébergement est requis");
      }

      if (!data.ageTypeSelections || data.ageTypeSelections.length === 0) {
        throw new Error("Au moins un type d'âge doit être sélectionné");
      }

      if (!data.roomTypeIds || data.roomTypeIds.length === 0) {
        throw new Error("Au moins un type de chambre doit être sélectionné");
      }

      // Création de la combinaison
      return await createCombination(data);
    } catch (error) {
      logger({
        message: "Erreur lors de la création de la combinaison",
        context: { error, data },
      }).error();
      throw error;
    }
  }

  /**
   * Met à jour une combinaison existante
   */
  async updateCombination(id: string, data: Partial<CreateCombinationInput>) {
    try {
      return await updateCombination(id, data);
    } catch (error) {
      logger({
        message: "Erreur lors de la mise à jour de la combinaison",
        context: { error, id, data },
      }).error();
      throw error;
    }
  }

  /**
   * Supprime une combinaison
   */
  async deleteCombination(id: string) {
    try {
      return await deleteCombination(id);
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression de la combinaison",
        context: { error, id },
      }).error();
      throw error;
    }
  }
}
