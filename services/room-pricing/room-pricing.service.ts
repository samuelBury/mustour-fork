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

export class RoomPricingService {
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
}
