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
import { AgeType, RoomPrice } from "@prisma/client";

interface AgeTypeItem {
  ageTypeId: string;
  count: number;
  ageType: AgeType;
}

interface AgeTypeCombinationWithDetails {
  id: string;
  name: string;
  ageTypes: AgeTypeItem[];
  roomTypes: Array<{
    roomTypeId: string;
    roomType: {
      id: string;
      name: string;
    };
  }>;
  RoomPrice: RoomPrice[];
}

interface PriceWithAgeType extends RoomPrice {
  ageType: AgeType | null;
}

export class RoomPricingService {
  /**
   * Récupère les prix pour un type de chambre et une période
   */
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

  /**
   * Récupère les combinaisons compatibles avec un type de chambre
   */
  async getCompatibleCombinations(roomTypeId: string, subPeriodId?: string) {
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
      const pricesByCombination: Record<string, PriceWithAgeType[]> = {};

      for (const combo of compatibleCombinations as AgeTypeCombinationWithDetails[]) {
        // Si la combinaison a des prix dans RoomPrice
        if (combo.RoomPrice && combo.RoomPrice.length > 0) {
          // Organiser les prix existants
          pricesByCombination[combo.id] = combo.RoomPrice.map((price) => {
            // Trouver l'ageType correspondant dans la combinaison
            const ageTypeItem = combo.ageTypes.find(
              (at) => at.ageTypeId === price.ageTypeId
            );

            return {
              ...price,
              ageType: ageTypeItem?.ageType || null,
            };
          });
        } else {
          // Générer des prix vides pour chaque type d'âge dans la combinaison
          const emptyPrices: PriceWithAgeType[] = [];

          combo.ageTypes.forEach((ageTypeItem) => {
            const { ageTypeId, count } = ageTypeItem;

            // Pour chaque personne de ce type dans la combinaison
            for (let i = 0; i < count; i++) {
              emptyPrices.push({
                id: "",
                roomTypeId,
                subPeriodId: subPeriodId || "",
                ageTypeCombinationId: combo.id,
                ageTypeId,
                position: i,
                purchasePrice: 0,
                sellingPrice: 0,
                createdAt: new Date(),
                updatedAt: new Date(),
                ageType: ageTypeItem.ageType,
              });
            }
          });

          pricesByCombination[combo.id] = emptyPrices;
        }
      }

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

  /**
   * Enregistre les prix pour un type de chambre, une combinaison et une période
   */
  async savePrices(input: SavePricesInput) {
    try {
      const { roomTypeId, ageTypeCombinationId, prices } = input;

      // Vérifier que le type de chambre appartient à l'organisation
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
