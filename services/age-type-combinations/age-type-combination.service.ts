import {
  getCombinationsByHostingId,
  getCombinationById,
  getPricesCombinationByPeriod,
} from "@/repository/age-type-combinations/queries";
import {
  createCombination,
  updateCombination,
  deleteCombination,
  CreateCombinationInput,
} from "@/repository/age-type-combinations/mutations";
import { logger } from "@/utils/logger";
import { getRoomPricesForPeriodAndRoomTypes } from "@/repository/room-pricing/queries";
import type {
  CombinationWithPricedAgeTypes,
  PricedAgeTypeLink,
  BaseCombinationWithDetails,
} from "@/types/ageTypeCombination";

type AgeTypeLink = {
  ageTypeId: string;
  label: string;
  count: number;
  ageType: { id: string; label: string };
};

export class AgeTypeCombinationService {
  /**
   * 1. Toujours développer les ageTypes en expandedAgeTypes avec position
   * 2. Si pas de periodId ou pas de roomTypeIds → prix = 0
   * 3. Sinon calculer déterminedPurchase/Selling à partir de RoomPrice
   */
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

  async getCombinationsListing(
    hostingId: string,
    periodId?: string,
    selectedRoomTypeIds?: string[]
  ): Promise<CombinationWithPricedAgeTypes[]> {
    try {
      const combinations = await getCombinationsByHostingId(hostingId);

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

  async getCombinationsByHostingId(
    hostingId: string,
    periodId?: string,
    selectedRoomTypeIds?: string[]
  ): Promise<ReturnType<typeof this.pricesCombinationAndAgeTypes>> {
    try {
      const combos = await getCombinationsByHostingId(hostingId);

      // 1️⃣ enrichir avec expandedAgeTypes + prix

      const pricesByPeriod = await getPricesCombinationByPeriod(periodId);

      return this.pricesCombinationAndAgeTypes(pricesByPeriod);
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des combinaisons",
        context: { error, hostingId },
      }).error();
      throw error;
    }
  }

  async pricesCombinationAndAgeTypes(
    period: Awaited<ReturnType<typeof getPricesCombinationByPeriod>>
  ) {
    // 1) Extraire pour chaque combinationId la liste des liens ageType/count
    const comboLinks: Record<string, AgeTypeLink[]> = {};
    for (const rp of period.RoomPrice) {
      const comboId = rp.ageTypeCombinationId;
      if (!comboLinks[comboId]) {
        // On initialise la liste avec tous les liens de cette combinaison
        comboLinks[comboId] = rp.ageTypeCombination.ageTypes.map((link) => ({
          ageTypeId: link.ageTypeId,
          label: link.ageType.label,
          count: link.count,
          ageType: { id: link.ageType.id, label: link.ageType.label },
        }));
      }
    }

    // 2) Grouper les prix par chambre (roomId) puis par combinaison (comboId)
    interface ComboBucket {
      combinationId: string;
      combinationName: string;
      ageTypes: Array<{
        ageTypeId: string;
        label: string;
        purchasePrice: number | null;
        sellingPrice: number | null;
      }>;
    }

    interface RoomBucket {
      roomId: string;
      roomName: string;
      combinations: Record<string, ComboBucket>;
    }

    const rooms: Record<string, RoomBucket> = {};

    for (const rp of period.RoomPrice) {
      const roomId = rp.roomType.id;
      const comboId = rp.ageTypeCombinationId;

      // Initialiser la chambre si nécessaire
      if (!rooms[roomId]) {
        rooms[roomId] = {
          roomId,
          roomName: rp.roomType.name || `Chambre ${roomId}`,
          combinations: {},
        };
      }
      const room = rooms[roomId];

      // Initialiser la combinaison pour cette chambre si nécessaire
      if (!room.combinations[comboId]) {
        room.combinations[comboId] = {
          combinationId: comboId,
          combinationName: rp.ageTypeCombination.name,
          ageTypes: [],
        };
      }
      const combo = room.combinations[comboId];

      // Ajouter l'entrée de prix existante pour cet ageType
      combo.ageTypes.push({
        ageTypeId: rp.ageType.id,
        label: rp.ageType.label,
        purchasePrice: rp.purchasePrice,
        sellingPrice: rp.sellingPrice,
      });
    }

    // 3) Compléter les ageTypes manquants pour chaque combo de chaque chambre
    for (const room of Object.values(rooms)) {
      for (const combo of Object.values(room.combinations)) {
        // Récupérer les liens count/ageType pour cette combinaison
        const links = comboLinks[combo.combinationId] || [];
        for (const link of links) {
          // Compter combien d'entrées de ce type sont déjà présentes
          const presentCount = combo.ageTypes.filter(
            (at) => at.ageTypeId === link.ageTypeId
          ).length;
          const missingCount = link.count - presentCount;
          // Ajouter les entrées manquantes avec prix null
          for (let i = 0; i < missingCount; i++) {
            combo.ageTypes.push({
              ageTypeId: link.ageType.id,
              label: link.ageType.label,
              purchasePrice: null,
              sellingPrice: null,
            });
          }
        }
      }
    }

    // 4) Construire et retourner le format final attendu par l'API
    return Object.values(rooms).map((room) => ({
      roomId: room.roomId,
      roomName: room.roomName,
      combinations: Object.values(room.combinations),
    }));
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
      const combination = await getCombinationById(id);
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
