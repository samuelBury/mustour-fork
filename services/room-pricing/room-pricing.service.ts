import { logger } from "@/utils/logger";
import { getCurrentUser } from "@/lib/lucia";
import {
  getPricesByRoomTypeAndSubPeriod,
  verifyRoomTypeOwnership,
  getCompatibleCombinations,
} from "@/repository/room-pricing/queries";
import {
  savePrices,
  SavePricesInput,
} from "@/repository/room-pricing/mutations";
import { SavePeriodBulkRoomPricesDto } from "@/types/periodMultiRoomPricing";
import { AgeTypeCombinationAndDetails } from "@/types/ageTypeCombination";
import { buildPricesByCombination } from "@/utils/pricing";
import { RoomPricingQueriesRepository } from "@/repository/room-pricing/queries";
import {
  RoomPricingMutationsRepository,
  RoomPriceMutationData,
} from "@/repository/room-pricing/mutations";
import { RoomPricingFormData, RoomPricing } from "@/types/hostingPricing";
import { RoomPrice } from "@prisma/client";
import { enrichAgeTypes } from "@/utils/ageTypeLabels";

export class RoomPricingService {
  private queriesRepo: RoomPricingQueriesRepository;
  private mutationsRepo: RoomPricingMutationsRepository;

  constructor() {
    this.queriesRepo = new RoomPricingQueriesRepository();
    this.mutationsRepo = new RoomPricingMutationsRepository();
  }

  async getPrices(roomTypeId: string, subPeriodId: string) {
    try {
      // Vérifier que le type de chambre appartient à l'organisation
      const roomType = await verifyRoomTypeOwnership(roomTypeId);

      if (!roomType) {
        throw new Error("Type de chambre non trouvé ou non autorisé");
      }
      // Récupérer les prix
      return await getPricesByRoomTypeAndSubPeriod(roomTypeId, subPeriodId);
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des prix",
        context: { error, roomTypeId, subPeriodId },
      }).error();
      throw error;
    }
  }

  async savePeriodBulkRoomPrices(
    data: SavePeriodBulkRoomPricesDto
  ): Promise<any[]> {
    const { periodId, roomTypeIds, ageTypeCombinationId, prices } = data;

    if (!prices || prices.length === 0) {
      throw new Error("Aucun prix fourni pour l'enregistrement");
    }
    for (const price of prices) {
      if (price.purchasePrice < 0 || price.sellingPrice < 0) {
        throw new Error("Les prix doivent être positifs ou nuls");
      }
    }

    const allResults = [];

    for (const roomTypeId of roomTypeIds) {
      const inputForSave: SavePricesInput = {
        roomTypeId,
        periodId,
        ageTypeCombinationId,
        prices: prices.map((p, index) => ({
          ageTypeId: p.ageTypeId,
          position: index,
          purchasePrice: p.purchasePrice,
          sellingPrice: p.sellingPrice,
        })),
      };

      try {
        const savedRoomTypePrices = await savePrices(inputForSave);
        allResults.push(...savedRoomTypePrices);
      } catch (error) {
        logger({
          message: `Service: Erreur lors de la sauvegarde des prix pour roomTypeId: ${roomTypeId}`,
          context: { error, inputForSave },
        }).error();
        throw error;
      }
    }

    return allResults;
  }

  async getCompatibleCombinationsAndPrices(
    roomTypeId: string,
    subPeriodId?: string
  ) {
    try {
      // Récupérer l'utilisateur et son organisation
      const user = await getCurrentUser();
      const { organizationId } = user;

      // Vérifier que le type de chambre appartient à l'organisation
      const roomType = await verifyRoomTypeOwnership(roomTypeId);

      if (!roomType) {
        throw new Error("Type de chambre non trouvé ou non autorisé");
      }

      // Récupérer les combinaisons compatibles
      const compatibleCombinations = await getCompatibleCombinations(
        roomTypeId,
        organizationId,
        subPeriodId
      );

      // Transformer les données pour inclure les informations d'ageType avec chaque prix
      const pricesByCombination = buildPricesByCombination(
        compatibleCombinations as AgeTypeCombinationAndDetails[],
        roomTypeId,
        subPeriodId
      );

      return {
        combinations: compatibleCombinations,
        pricesByCombination,
      };
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des combinaisons compatibles",
        context: { error, roomTypeId },
      }).error();
      throw error;
    }
  }

  async savePrices(input: SavePricesInput) {
    try {
      const { roomTypeId, prices } = input;

      const roomType = await verifyRoomTypeOwnership(roomTypeId);

      if (!roomType) {
        throw new Error("Type de chambre non trouvé ou non autorisé");
      }

      // Validation des prix
      if (!prices || prices.length === 0) {
        throw new Error("Aucun prix fourni pour l'enregistrement");
      }

      // Vérifier que tous les prix ont des valeurs positives
      for (const price of prices) {
        if (price.purchasePrice < 0 || price.sellingPrice < 0) {
          throw new Error("Les prix doivent être positifs ou nuls");
        }

        if (!price.ageTypeId) {
          throw new Error(
            "L'identifiant du type d'âge est requis pour chaque prix"
          );
        }

        if (price.position < 0) {
          throw new Error("La position doit être un nombre positif ou nul");
        }
      }

      // Enregistrer les prix
      return await savePrices(input);
    } catch (error) {
      logger({
        message: "Erreur lors de l'enregistrement des prix",
        context: { error, input },
      }).error();
      throw error;
    }
  }

  async getRoomPricingData(
    hostingId: string,
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE",
    pricingDateId?: string,
    pricingDateIso?: string
  ) {
    // Si on a une date ISO pour SALE, trouver le pricingDateId correspondant
    let effectivePricingDateId = pricingDateId;
    if (pricingType === "SALE" && pricingDateIso && !pricingDateId) {
      const pricingDate = await this.queriesRepo.findPricingDateByDateAndType(
        new Date(pricingDateIso),
        "SALE",
        periodId,
        subPeriodId
      );
      effectivePricingDateId = pricingDate?.id;
    }

    // Récupérer les chambres
    const rooms = await this.queriesRepo.getRoomTypes(hostingId);

    // Récupérer les types d'âge et les enrichir avec displayLabel
    const ageTypes = await this.queriesRepo.getAgeTypes(hostingId);
    const enrichedAgeTypes = enrichAgeTypes(ageTypes);

    // Récupérer les prix existants pour toutes les chambres
    const roomTypeIds = rooms.map((room) => room.id);
    const existingPrices = await this.queriesRepo.getRoomPricesForMultipleRooms(
      roomTypeIds,
      periodId,
      subPeriodId,
      pricingType,
      effectivePricingDateId
    );

    // Organiser les données - ne retourner que les chambres qui ont des prix
    const roomsPricing: RoomPricing[] = rooms
      .map((room) => {
        const roomPrices = existingPrices.filter(
          (price) => price.roomTypeId === room.id
        );

        // Si aucun prix pour cette chambre, retourner null
        if (roomPrices.length === 0) {
          return null;
        }

        // Extraire basePrice et minPrice depuis le premier RoomPrice (tous devraient avoir les mêmes valeurs pour une chambre)
        const firstPrice = roomPrices[0];
        const basePrice = firstPrice ? (firstPrice as any).basePrice || 0 : 0;
        const minimumPrice = firstPrice ? (firstPrice as any).minPrice || 0 : 0;

        return {
          roomId: room.id,
          basePrice,
          minimumPrice,
          ageTypePrices: roomPrices.map((price) => ({
            ageTypeId: price.ageTypeId,
            price: price.sellingPrice,
            position: price.position,
            singleRoomSupplement: price.singleRoomSupplement ?? undefined,
            singleRoomFixedSupplement: price.singleRoomFixedSupplement ?? undefined,
          })),
        };
      })
      .filter((roomPricing) => roomPricing !== null) as RoomPricing[];

    return {
      rooms,
      ageTypes: enrichedAgeTypes,
      roomsPricing,
    };
  }

  async saveRoomPricing(data: RoomPricingFormData): Promise<void> {
    let {
      hostingId,
      periodId,
      subPeriodId,
      pricingType,
      roomsPricing,
      pricingDateId,
      pricingDate,
    } = data;

    // Validation des données
    if (!hostingId || roomsPricing.length === 0) {
      throw new Error("Données invalides pour la sauvegarde du pricing");
    }

    // Pour SALE avec une date mais sans pricingDateId, créer/récupérer la PricingDate
    if (pricingType === "SALE" && pricingDate && !pricingDateId) {
      const salePricingDate = await this.mutationsRepo.findOrCreatePricingDate({
        date: new Date(pricingDate),
        pricingType: "SALE",
        periodId,
        subPeriodId,
      });
      pricingDateId = salePricingDate.id;
    }

    // Récupérer les prix existants pour comparaison
    const roomTypeIds = roomsPricing.map((rp) => rp.roomId);
    const existingPrices = await this.queriesRepo.getRoomPricesForMultipleRooms(
      roomTypeIds,
      periodId,
      subPeriodId,
      pricingType,
      pricingDateId ?? undefined
    );

    // Convertir les données du frontend vers le format repository
    const newRoomPrices: RoomPriceMutationData[] = [];

    for (const roomPricing of roomsPricing) {
      // Préparer les prix par type d'âge
      for (const ageTypePrice of roomPricing.ageTypePrices) {
        newRoomPrices.push({
          roomTypeId: roomPricing.roomId,
          ageTypeId: ageTypePrice.ageTypeId,
          position: ageTypePrice.position,
          sellingPrice: ageTypePrice.price,
          basePrice: roomPricing.basePrice,
          minPrice: roomPricing.minimumPrice,
          periodId,
          subPeriodId,
          pricingType,
          pricingDateId: pricingDateId ?? undefined,
          singleRoomSupplement: ageTypePrice.singleRoomSupplement,
          singleRoomFixedSupplement: ageTypePrice.singleRoomFixedSupplement,
        });
      }
    }

    // Analyser les différences
    const { pricesToCreate, pricesToUpdate, priceIdsToDelete } =
      this.analyzePricingDifferences(newRoomPrices, existingPrices);
    
    // Exécuter les opérations séparément
    await this.deleteRoomPrices(priceIdsToDelete);
    await this.createRoomPrices(
      pricesToCreate,
      periodId,
      subPeriodId,
      pricingType,
      pricingDateId ?? undefined
    );
    await this.updateRoomPrices(pricesToUpdate);
  }

  private analyzePricingDifferences(
    newRoomPrices: RoomPriceMutationData[],
    existingPrices: RoomPrice[]
  ) {
    // Créer un map des prix existants pour comparaison
    const existingMap = new Map(
      existingPrices.map((price) => [
        `${price.roomTypeId}-${price.ageTypeId}-${price.position}`,
        price,
      ])
    );

    // Créer un map des nouveaux prix
    const newMap = new Map(
      newRoomPrices.map((price) => [
        `${price.roomTypeId}-${price.ageTypeId}-${price.position}`,
        price,
      ])
    );

    // Identifier les prix à supprimer
    const priceIdsToDelete = [];
    for (const [key, existingPrice] of existingMap) {
      if (!newMap.has(key)) {
        priceIdsToDelete.push(existingPrice.id);
      }
    }

    // Identifier les prix à créer
    const pricesToCreate = [];
    for (const [key, newPrice] of newMap) {
      const existingPrice = existingMap.get(key);
      if (!existingPrice) {
        pricesToCreate.push(newPrice);
      }
    }

    // Identifier les prix à mettre à jour
    const pricesToUpdate = [];
    for (const [key, newPrice] of newMap) {
      const existingPrice = existingMap.get(key);
      if (
        existingPrice &&
        (existingPrice.sellingPrice !== newPrice.sellingPrice ||
          existingPrice.basePrice !== newPrice.basePrice ||
          existingPrice.minPrice !== newPrice.minPrice ||
          existingPrice.singleRoomSupplement !== newPrice.singleRoomSupplement ||
          existingPrice.singleRoomFixedSupplement !== newPrice.singleRoomFixedSupplement)
      ) {
        pricesToUpdate.push({
          id: existingPrice.id,
          sellingPrice: newPrice.sellingPrice,
          basePrice: newPrice.basePrice,
          minPrice: newPrice.minPrice,
          singleRoomSupplement: newPrice.singleRoomSupplement,
          singleRoomFixedSupplement: newPrice.singleRoomFixedSupplement,
        });
      }
    }

    return { pricesToCreate, pricesToUpdate, priceIdsToDelete };
  }

  private async createRoomPrices(
    roomPrices: RoomPriceMutationData[],
    periodId?: string,
    subPeriodId?: string,
    pricingType?: "PURCHASE" | "SALE" | "ALLOTMENT",
    pricingDateId?: string
  ): Promise<void> {
    if (roomPrices.length > 0) {
      await this.mutationsRepo.createRoomPrices(
        roomPrices,
        periodId,
        subPeriodId,
        pricingType,
        pricingDateId
      );
    }
  }

  private async updateRoomPrices(
    updates: Array<{
      id: string;
      sellingPrice: number;
      basePrice?: number;
      minPrice?: number;
      singleRoomSupplement?: number;
      singleRoomFixedSupplement?: number;
    }>
  ): Promise<void> {
    if (updates.length > 0) {
      await this.mutationsRepo.updateRoomPrices(updates);
    }
  }

  private async deleteRoomPrices(priceIds: string[]): Promise<void> {
    if (priceIds.length > 0) {
      await this.mutationsRepo.deleteRoomPricesByIds(priceIds);
    }
  }

  async deleteRoomPricing(
    roomId: string,
    periodId?: string,
    subPeriodId?: string,
    pricingType: "PURCHASE" | "SALE" | "ALLOTMENT" = "SALE"
  ): Promise<void> {
    try {
      // Vérifier que le type de chambre appartient à l'organisation
      const roomType = await verifyRoomTypeOwnership(roomId);

      if (!roomType) {
        throw new Error("Type de chambre non trouvé ou non autorisé");
      }

      await this.mutationsRepo.deleteRoomPrices(
        roomId,
        periodId,
        subPeriodId,
        pricingType
      );
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression des prix de la chambre",
        context: { error, roomId, periodId, subPeriodId },
      }).error();
      throw error;
    }
  }
}
