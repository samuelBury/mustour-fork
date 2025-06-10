import { MealMutationsRepository } from "@/repository/restauration-hosting/mutations";
import { MealQueriesRepository } from "@/repository/restauration-hosting/queries";
import {
  MealDefaultCreateInput,
  MealDefaultDTO,
  MealOverrideDTO,
  MealDefaultWithRelations,
} from "@/types/hostingRestoration";
import { logger } from "@/utils/logger";
import { MealDefault, MealSubPeriodOverride, MealType } from "@prisma/client";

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
  private queriesRepository: MealQueriesRepository;
  private mutationsRepository: MealMutationsRepository;

  constructor() {
    this.queriesRepository = new MealQueriesRepository();
    this.mutationsRepository = new MealMutationsRepository();
  }

  // Récupérer tous les types de repas
  async getAllMealTypes(): Promise<MealType[]> {
    return this.queriesRepository.getAllMealTypes();
  }

  // Récupérer tous les repas par défaut pour une période
  async getMealDefaultsByPeriodId(periodId: string) {
    const mealDefaults = await this.queriesRepository.getMealDefaultsByPeriodId(
      periodId
    );

    const restorationType =
      await this.queriesRepository.getPeriodRestorationType(periodId);

    const formattedData = await this.formatData(mealDefaults);

    return {
      rawData: mealDefaults,
      formattedData,
      restorationType,
    };
  }

  async formatData(mealDefaults: MealDefaultDTO[] | MealOverrideDTO[]) {
    // Organiser les données pour le client
    const formattedData: MealFormData = {};

    for (const mealDefault of mealDefaults) {
      if (!formattedData[mealDefault.ageTypeId]) {
        formattedData[mealDefault.ageTypeId] = {};
      }

      // Conversion propre des types Decimal/number vers number
      const buyingPrice = mealDefault.buyingPrice
        ? typeof mealDefault.buyingPrice === "object"
          ? Number(mealDefault.buyingPrice)
          : mealDefault.buyingPrice
        : null;
      const sellingPrice = mealDefault.sellingPrice
        ? typeof mealDefault.sellingPrice === "object"
          ? Number(mealDefault.sellingPrice)
          : mealDefault.sellingPrice
        : null;

      formattedData[mealDefault.ageTypeId][mealDefault.mealType.name] = {
        included: mealDefault.included,
        buyingPrice: buyingPrice,
        sellingPrice: sellingPrice,
      };
    }

    return formattedData;
  }

  // Enregistrer de multiples repas par défaut pour une période
  async saveMealDefaults(
    periodId: string,
    formData: MealFormData,
    mealTypes: MealType[]
  ) {
    // Transformer les données du formulaire en format pour le repository
    const promises: Promise<MealDefault>[] = [];

    // Créer un mappage entre les noms de repas et les IDs
    const mealTypeMap = new Map<string, string>();
    for (const mealType of mealTypes) {
      mealTypeMap.set(mealType.name, mealType.id);
    }

    // Pour chaque type d'âge et repas
    for (const [ageTypeId, meals] of Object.entries(formData)) {
      for (const [mealTypeName, mealData] of Object.entries(meals)) {
        const mealTypeId = mealTypeMap.get(mealTypeName);

        if (!mealTypeId) {
          continue; // Ignorer les repas qui n'ont pas d'ID correspondant
        }

        const mealDefaultData: MealDefaultCreateInput = {
          pricingPeriodId: periodId,
          ageTypeId,
          mealTypeId,
          included: mealData.included,
          buyingPrice: !mealData.included ? mealData.buyingPrice : null,
          sellingPrice: !mealData.included ? mealData.sellingPrice : null,
        };

        promises.push(
          this.mutationsRepository.upsertMealDefault(mealDefaultData)
        );
      }
    }

    // Exécuter toutes les opérations en parallèle
    return Promise.all(promises);
  }

  // Supprimer un repas par défaut
  async deleteMealDefault(id: string) {
    return this.mutationsRepository.deleteMealDefault(id);
  }

  // Supprimer un type de repas
  async deleteMealType(id: string) {
    return this.mutationsRepository.deleteMealType(id);
  }

  // Supprimer tous les repas par défaut pour une période et un type de repas
  async deleteMealsByPeriodAndType(periodId: string, mealTypeId: string) {
    return this.mutationsRepository.deleteMealDefaultsByPeriodAndType(
      periodId,
      mealTypeId
    );
  }

  // Créer un nouveau type de repas
  async createMealType(name: string) {
    return this.mutationsRepository.createMealType(name);
  }

  // Mise à jour d'un type de repas
  async updateMealType(id: string, name: string) {
    return this.mutationsRepository.updateMealType(id, name);
  }

  // Vérifier si un type de repas est utilisé dans d'autres périodes
  async isMealTypeUsedInOtherPeriods(
    mealTypeId: string,
    currentPeriodId: string
  ): Promise<boolean> {
    return this.queriesRepository.isMealTypeUsedInOtherPeriods(
      mealTypeId,
      currentPeriodId
    );
  }

  // Mettre à jour la variante demi-pension
  async updateHalfBoardVariant(variant: string): Promise<MealType> {
    // On utilise "demi-pension" comme nom du type de repas par défaut
    return this.mutationsRepository.updateHalfBoardVariant(
      "demi-pension",
      variant
    );
  }

  // Fonction qui gère tout le processus de mise à jour des repas pour une période
  async processMealUpdates(
    periodId: string,
    formData: MealFormData,
    halfBoardVariant?: string,
    restorationType?: string
  ) {
    // 1. Récupérer les repas existants pour cette période
    const existingMeals = await this.getMealDefaultsByPeriodId(periodId);

    // 2. Récupérer tous les types de repas existants
    const existingMealTypes = await this.getAllMealTypes();

    // 3. Créer un mapping des types de repas existants (nom -> objet MealType)
    const mealTypeMap = new Map<string, MealType>();
    existingMealTypes.forEach((mealType) => {
      mealTypeMap.set(mealType.name, mealType);
    });

    // 4. Collecter tous les noms de types de repas utilisés dans les données soumises
    const usedMealTypeNames = new Set<string>();
    for (const ageTypeData of Object.values(formData)) {
      for (const mealTypeName of Object.keys(ageTypeData)) {
        usedMealTypeNames.add(mealTypeName);
      }
    }

    // 5. Créer les types de repas manquants
    const newMealTypes: MealType[] = [];
    const newMealTypesPromises = [];

    for (const mealTypeName of usedMealTypeNames) {
      if (!mealTypeMap.has(mealTypeName)) {
        newMealTypesPromises.push(
          this.createMealType(mealTypeName).then((newType) => {
            mealTypeMap.set(newType.name, newType);
            newMealTypes.push(newType);
            return newType;
          })
        );
      }
    }

    if (newMealTypesPromises.length > 0) {
      await Promise.all(newMealTypesPromises);
    }

    // 6. Collecter tous les types de repas (existants + nouveaux)
    const allMealTypes = [...existingMealTypes, ...newMealTypes];

    // 7. Identifier les repas à supprimer (ceux qui existaient mais ne sont plus dans le formulaire)
    const mealsToDelete = [];

    if (existingMeals?.rawData?.length > 0) {
      const existingMealData = existingMeals.rawData;

      for (const existingMeal of existingMealData) {
        const ageTypeId = existingMeal.ageTypeId;
        const mealTypeName = existingMeal.mealType.name;

        // Vérifier si ce type de repas pour ce type d'âge existe encore dans le formulaire
        const stillExists =
          formData[ageTypeId] &&
          formData[ageTypeId][mealTypeName] !== undefined;

        if (!stillExists) {
          mealsToDelete.push(existingMeal.id);
        }
      }
    }

    // 8. Supprimer les repas qui ne sont plus présents
    const deletePromises = mealsToDelete.map((id) =>
      this.deleteMealDefault(id)
    );

    if (deletePromises.length > 0) {
      await Promise.all(deletePromises);
    }

    // 9. Sauvegarder les repas
    const savedMeals = await this.saveMealDefaults(
      periodId,
      formData,
      allMealTypes
    );

    // 10. Supprimer les types de repas inutilisés
    const updatedMeals = await this.getMealDefaultsByPeriodId(periodId);

    const stillUsedMealTypeIds = new Set<string>();
    if (updatedMeals?.rawData?.length > 0) {
      updatedMeals.rawData.forEach((meal) => {
        stillUsedMealTypeIds.add(meal.mealTypeId);
      });
    }

    const mealTypeDeletePromises: Promise<any>[] = [];

    for (const mealType of allMealTypes) {
      if (!stillUsedMealTypeIds.has(mealType.id)) {
        const isUsedElsewhere = await this.isMealTypeUsedInOtherPeriods(
          mealType.id,
          periodId
        );

        if (!isUsedElsewhere) {
          mealTypeDeletePromises.push(this.deleteMealType(mealType.id));
        }
      }
    }

    let deletedMealTypesCount = 0;
    if (mealTypeDeletePromises.length > 0) {
      await Promise.all(mealTypeDeletePromises);
      deletedMealTypesCount = mealTypeDeletePromises.length;
    }

    // 11. Sauvegarder la variante de demi-pension si elle est fournie
    let updatedHalfBoardVariant = null;
    if (halfBoardVariant) {
      // Mettre à jour le type de repas "demi-pension" avec la variante
      const updatedMealType = await this.updateHalfBoardVariant(
        halfBoardVariant
      );
      updatedHalfBoardVariant = updatedMealType.halfBoardVariant;

      // Assurer que le type "demi-pension" est créé s'il ne l'est pas déjà
      if (!usedMealTypeNames.has("demi-pension")) {
        // Si le type "demi-pension" n'est pas dans les données soumises, on l'ajoute
        for (const ageTypeId of Object.keys(formData)) {
          if (!formData[ageTypeId]["demi-pension"]) {
            // Ajouter la demi-pension avec des valeurs par défaut pour chaque type d'âge
            formData[ageTypeId]["demi-pension"] = {
              included: false,
              buyingPrice: null,
              sellingPrice: null,
            };
          }
        }
      }
    }

    // 12. Sauvegarder le type de restauration si fourni
    if (restorationType) {
      await this.mutationsRepository.updatePeriodRestorationType(
        periodId,
        restorationType
      );
    }

    return {
      success: true,
      stats: {
        saved: savedMeals.length,
        deleted: deletePromises.length,
        newMealTypes: newMealTypes.length,
        deletedMealTypes: deletedMealTypesCount,
      },
      halfBoardVariant: updatedHalfBoardVariant,
      restorationType,
    };
  }

  async getMergedMealPrices(subPeriodId: string): Promise<{
    rawData: Array<MealDefaultDTO | MealOverrideDTO>;
    formattedData: MealFormData;
    restorationType?: string | null;
  }> {
    let defaults: MealDefaultWithRelations[] = [];
    let overrides: MealOverrideDTO[] = [];
    let periodId: string | null = null;

    try {
      ({ defaults, overrides } =
        await this.queriesRepository.getSubPeriodMealDefaults(subPeriodId));

      // Récupérer le periodId à partir de la première entrée pour récupérer le restorationType
      if (defaults.length > 0) {
        periodId = defaults[0].pricingPeriodId;
      } else if (overrides.length > 0 && "pricingPeriodId" in overrides[0]) {
        periodId = (
          overrides[0] as MealOverrideDTO & { pricingPeriodId: string }
        ).pricingPeriodId;
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des données de restauration",
        context: error,
      }).error();
    }

    // Récupérer le type de restauration si on a un periodId
    let restorationType: string | null = null;
    if (periodId) {
      restorationType = await this.queriesRepository.getPeriodRestorationType(
        periodId
      );
    }

    // 👇 fusion en Map pour écraser defaults par overrides
    const map = new Map<string, MealDefaultDTO | MealOverrideDTO>();
    defaults.forEach((d) => {
      const key = `${d.ageTypeId}::${d.mealTypeId}`;
      map.set(key, d);
    });
    overrides.forEach((o) => {
      const key = `${o.ageTypeId}::${o.mealTypeId}`;
      map.set(key, o);
    });

    const merged = Array.from(map.values());

    const formattedData = await this.formatData(merged);

    return {
      rawData: merged,
      formattedData,
      restorationType,
    };
  }

  async processSubPeriodMealOverrides(
    subPeriodId: string,
    periodId: string,
    subPeriodFormData: MealFormData
  ) {
    const [periodMeals, subPeriodMeals] = await Promise.all([
      this.getMealDefaultsByPeriodId(periodId),
      this.getMergedMealPrices(subPeriodId),
    ]);

    const mealTypes = await this.getAllMealTypes();
    const mealTypeMap = new Map<string, string>();
    mealTypes.forEach((type) => mealTypeMap.set(type.name, type.id));

    const toUpsert: Parameters<
      MealMutationsRepository["upsertMealSubPeriodOverride"]
    >[0][] = [];
    const toDelete: string[] = [];

    const subPeriodRaw = subPeriodMeals.rawData.filter(
      (m): m is MealSubPeriodOverride & { id: string } =>
        "buyingPrice" in m &&
        "pricingSubPeriodId" in m &&
        Boolean((m as { pricingSubPeriodId?: string }).pricingSubPeriodId)
    );

    const subPeriodRawMap = new Map<string, MealSubPeriodOverride>();
    subPeriodRaw.forEach((m) => {
      const key = `${m.ageTypeId}::${m.mealTypeId}`;
      subPeriodRawMap.set(key, m);
    });

    for (const [ageTypeId, meals] of Object.entries(subPeriodFormData)) {
      for (const [mealTypeName, subMeal] of Object.entries(meals)) {
        const mealTypeId = mealTypeMap.get(mealTypeName);
        if (!mealTypeId) continue;

        const key = `${ageTypeId}::${mealTypeId}`;
        const periodMeal = periodMeals.formattedData[ageTypeId]?.[mealTypeName];

        const isDifferent =
          !periodMeal ||
          periodMeal.included !== subMeal.included ||
          (!subMeal.included &&
            (periodMeal.buyingPrice !== subMeal.buyingPrice ||
              periodMeal.sellingPrice !== subMeal.sellingPrice));

        if (isDifferent) {
          toUpsert.push({
            pricingPeriodId: periodId,
            pricingSubPeriodId: subPeriodId,
            ageTypeId,
            mealTypeId,
            included: subMeal.included,
            buyingPrice: !subMeal.included ? subMeal.buyingPrice ?? null : null,
            sellingPrice: !subMeal.included
              ? subMeal.sellingPrice ?? null
              : null,
          });
        } else if (subPeriodRawMap.has(key)) {
          toDelete.push(subPeriodRawMap.get(key)!.id);
        }
      }
    }

    await Promise.all(
      toDelete.map((id) =>
        this.mutationsRepository.deleteMealSubPeriodOverride(id)
      )
    );

    try {
      const saved = await Promise.all(
        toUpsert.map((data) =>
          this.mutationsRepository.upsertMealSubPeriodOverride({
            ...data,
            pricingPeriodId: periodId,
          })
        )
      );
      return {
        success: true,
        stats: {
          saved: saved.length,
          deleted: toDelete.length,
        },
      };
    } catch (error) {
      return {
        success: false,
      };
    }
  }

  // Nouvelles méthodes pour les lignes de restauration granulaires

  /**
   * Récupérer les lignes de restauration pour une période
   */
  async getRestorationLinesByPeriodId(
    periodId: string
  ): Promise<RestorationLine[]> {
    const DEBUG = process.env.NODE_ENV === "development";

    try {
      // Récupérer tous les repas existants pour cette période
      const mealDefaults = await this.getMealDefaultsByPeriodId(periodId);

      if (
        !mealDefaults.formattedData ||
        Object.keys(mealDefaults.formattedData).length === 0
      ) {
        return [];
      }

      // Grouper les repas par "type logique" en analysant les combinaisons
      const restorationLines: RestorationLine[] = [];

      // Analyser les repas existants pour créer des groupes logiques
      const mealsPerAgeType = mealDefaults.formattedData;

      // Prendre le premier type d'âge comme référence pour identifier les repas
      const firstAgeTypeId = Object.keys(mealsPerAgeType)[0];
      if (!firstAgeTypeId) return [];

      const availableMeals = Object.keys(mealsPerAgeType[firstAgeTypeId]);

      // Analyser les combinaisons de repas pour déterminer les types de restauration
      const mealCombinations = this.analyzeMealCombinations(availableMeals);

      // Créer une ligne de restauration pour chaque combinaison détectée
      mealCombinations.forEach((combination, index) => {
        const mealsByName: Record<
          string,
          Record<
            string,
            {
              included: boolean;
              buyingPrice?: number | null;
              sellingPrice?: number | null;
            }
          >
        > = {};

        // Pour chaque repas de cette combinaison
        combination.meals.forEach((mealName) => {
          mealsByName[mealName] = {};

          // Pour chaque type d'âge
          Object.entries(mealsPerAgeType).forEach(
            ([ageTypeId, ageTypeMeals]) => {
              if (ageTypeMeals[mealName]) {
                mealsByName[mealName][ageTypeId] = ageTypeMeals[mealName];
              }
            }
          );
        });

        const line: RestorationLine = {
          id: `restored-${index}-${Date.now()}`,
          type: combination.type,
          label: combination.label,
          meals: mealsByName,
        };

        restorationLines.push(line);
      });

      return restorationLines;
    } catch (error) {
      logger({
        message: "Erreur lors de la récupération des lignes de restauration",
        context: { periodId, error },
      }).error();
      return [];
    }
  }

  /**
   * Analyser les combinaisons de repas pour déterminer les types de restauration
   */
  private analyzeMealCombinations(availableMeals: string[]): Array<{
    type: string;
    label: string;
    meals: string[];
  }> {
    const combinations = [];
    const sortedMeals = [...availableMeals].sort();

    // Vérifier les types prédéfinis avec tri pour éviter les problèmes d'ordre
    if (
      this.hasExactMeals(sortedMeals, [
        "all",
        "dejeuner",
        "diner",
        "petit-dejeuner",
      ])
    ) {
      combinations.push({
        type: "all-inclusive",
        label: "All inclusive",
        meals: ["petit-dejeuner", "dejeuner", "diner", "all"],
      });
    } else if (
      this.hasExactMeals(sortedMeals, ["dejeuner", "diner", "petit-dejeuner"])
    ) {
      // Par défaut, on considère que c'est une demi-pension si on a ces 3 repas
      combinations.push({
        type: "demi-pension",
        label: "Demi-pension",
        meals: ["petit-dejeuner", "dejeuner", "diner"],
      });
    } else {
      // Créer une seule ligne groupée pour tous les repas restants
      combinations.push({
        type: "configuration-personnalisee",
        label: "Configuration personnalisée",
        meals: availableMeals,
      });
    }

    return combinations;
  }

  /**
   * Vérifier si les repas disponibles correspondent exactement à une liste donnée
   */
  private hasExactMeals(
    availableMeals: string[],
    expectedMeals: string[]
  ): boolean {
    const sortedAvailable = [...availableMeals].sort();
    const sortedExpected = [...expectedMeals].sort();
    return (
      sortedExpected.length === sortedAvailable.length &&
      sortedExpected.every((meal) => sortedAvailable.includes(meal))
    );
  }

  /**
   * Sauvegarder les lignes de restauration
   */
  async saveRestorationLines(
    periodId: string,
    restorationLines: RestorationLine[]
  ): Promise<{
    success: boolean;
    stats: {
      saved: number;
      restorationLines: number;
    };
  }> {
    try {
      // Récupérer ou créer les types de repas nécessaires
      const existingMealTypes = await this.getAllMealTypes();
      const mealTypeMap = new Map<string, string>();
      existingMealTypes.forEach((type) => mealTypeMap.set(type.name, type.id));

      // Collecter tous les noms de repas utilisés
      const allMealNames = new Set<string>();
      restorationLines.forEach((line) => {
        Object.keys(line.meals).forEach((mealName) => {
          allMealNames.add(mealName);
        });
      });

      // Créer les types de repas manquants
      for (const mealName of allMealNames) {
        if (!mealTypeMap.has(mealName)) {
          const newMealType = await this.createMealType(mealName);
          mealTypeMap.set(mealName, newMealType.id);
        }
      }

      // Supprimer tous les repas existants pour cette période
      const deleteResult =
        await this.mutationsRepository.deleteMealDefaultsByPeriodId(periodId);

      // Convertir les lignes de restauration en format MealDefault
      const mealDefaultsToCreate: MealDefaultCreateInput[] = [];

      restorationLines.forEach((line, lineIndex) => {
        Object.entries(line.meals).forEach(([mealName, ageTypeData]) => {
          Object.entries(ageTypeData).forEach(([ageTypeId, mealData]) => {
            const mealTypeId = mealTypeMap.get(mealName);
            if (mealTypeId) {
              mealDefaultsToCreate.push({
                pricingPeriodId: periodId,
                ageTypeId,
                mealTypeId,
                included: mealData.included,
                buyingPrice: mealData.buyingPrice,
                sellingPrice: mealData.sellingPrice,
              });
            }
          });
        });
      });

      // Sauvegarder tous les repas
      const savedMeals = await Promise.all(
        mealDefaultsToCreate.map((data, index) => {
          return this.mutationsRepository.upsertMealDefault(data);
        })
      );

      return {
        success: true,
        stats: {
          saved: savedMeals.length,
          restorationLines: restorationLines.length,
        },
      };
    } catch (error) {
      logger({
        message: "Erreur lors de la sauvegarde des lignes de restauration",
        context: { periodId, restorationLines, error },
      }).error();
      throw error;
    }
  }
}
