import { MealMutationsRepository } from "@/repository/restauration-hosting/mutations";
import { MealQueriesRepository } from "@/repository/restauration-hosting/queries";
import { FrontendRestorationLine } from "@/types/hostingRestoration";
import { MealType } from "@prisma/client";

export interface MealFormData {
  [ageTypeId: string]: {
    [mealType: string]: {
      included: boolean;
      buyingPrice?: number | null;
      sellingPrice?: number | null;
    };
  };
}

// Interface pour les lignes de restauration
export interface RestorationLine {
  id: string;
  type: string;
  label: string;
  meals: Record<
    string,
    Record<
      string,
      {
        included: boolean;
        buyingPrice?: number | null;
        sellingPrice?: number | null;
      }
    >
  >;
}

export class MealService {
  private queriesRepo: MealQueriesRepository;
  private mutationsRepo: MealMutationsRepository;

  constructor() {
    this.queriesRepo = new MealQueriesRepository();
    this.mutationsRepo = new MealMutationsRepository();
  }

  async getRestorationLinesByPeriodId(
    periodId: string
  ): Promise<FrontendRestorationLine[]> {
    try {
      const dbLines = await this.queriesRepo.getRestorationLinesByPeriodId(
        periodId
      );
      return this.queriesRepo.transformToFrontendFormat(dbLines);
    } catch (error) {
      console.error(
        "Erreur lors de la récupération des lignes de restauration:",
        error
      );
      // Fallback: retourner un tableau vide si la table n'existe pas encore
      return [];
    }
  }

  async getRestorationLinesBySubPeriodId(
    subPeriodId: string
  ): Promise<FrontendRestorationLine[]> {
    try {
      const dbLines = await this.queriesRepo.getRestorationLinesBySubPeriodId(
        subPeriodId
      );
      return this.queriesRepo.transformToFrontendFormat(dbLines);
    } catch (error) {
      console.error(
        "Erreur lors de la récupération des lignes de restauration pour sous-période:",
        error
      );
      // Fallback: retourner un tableau vide si la table n'existe pas encore
      return [];
    }
  }

  async getAllMealTypes(): Promise<MealType[]> {
    return this.queriesRepo.getAllMealTypes();
  }

  async createMealType(name: string): Promise<MealType> {
    return this.mutationsRepo.createMealType(name);
  }

  async saveRestorationLines(
    periodId?: string,
    subPeriodId?: string,
    restorationLines: FrontendRestorationLine[] = []
  ): Promise<void> {
    try {
      await this.mutationsRepo.saveRestorationLines(
        periodId,
        subPeriodId,
        restorationLines
      );
    } catch (error) {
      console.error(
        "Erreur lors de la sauvegarde des lignes de restauration:",
        error
      );
      throw new Error("Impossible de sauvegarder les lignes de restauration");
    }
  }
}
