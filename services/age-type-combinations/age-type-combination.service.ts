import {
  getCombinationsByHostingId,
  getCombinationById,
} from "@/repository/age-type-combinations/queries";
import {
  createCombination,
  updateCombination,
  deleteCombination,
  CreateCombinationInput,
} from "@/repository/age-type-combinations/mutations";
import { logger } from "@/utils/logger";

export class AgeTypeCombinationService {
  /**
   * Récupère toutes les combinaisons pour un hébergement
   */
  async getCombinationsByHostingId(hostingId: string) {
    try {
      return await getCombinationsByHostingId(hostingId);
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
  async getCombinationById(id: string) {
    try {
      const combination = await getCombinationById(id);
      if (!combination) {
        throw new Error("Combinaison non trouvée");
      }
      return combination;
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
