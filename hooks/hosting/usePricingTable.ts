import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  AgeTypeFormData,
  RoomPricing,
  PricingTableRow,
  PricingTableData,
  AgeTypePrice,
} from "@/types/hostingPricing";
import { CLIENT_TYPE_OPTIONS, BaseType } from "@/types/age-types";

interface UsePricingTableProps {
  ageTypes: AgeTypeFormData[];
  roomPricing: RoomPricing;
  onUpdatePricing: (ageTypePrices: AgeTypePrice[]) => void;
}

/**
 * Fonction utilitaire pour initialiser les données du tableau de tarification
 * Transforme les données de tarification existantes en structure de tableau organisée par type d'âge
 * @param roomPricing - Données de tarification de la chambre existantes
 * @param ageTypes - Types d'âge disponibles
 * @returns Structure de données initialisée avec les positions maximales
 */
const initializeTableData = (
  roomPricing: RoomPricing,
  ageTypes: AgeTypeFormData[]
): { data: PricingTableData; maxPositions: Record<string, number> } => {
  // Structure de données organisée par catégories d'âge
  const tableData: PricingTableData = {
    adults: [],
    children: [],
    childrenOutside: [],
    babies: [],
  };

  // Nombre maximum de positions (colonnes) pour chaque section
  const maxPositions: Record<string, number> = {
    adults: 1,
    children: 1,
    childrenOutside: 1,
    babies: 1,
  };

  // Grouper les prix par type d'âge et statut "hors chambre parents"
  const groupedByType: Record<string, PricingTableRow> = {};

  // Parcourir tous les prix existants et les regrouper
  roomPricing.ageTypePrices.forEach((price) => {
    const ageType = ageTypes.find((at) => at.id === price.ageTypeId);
    if (!ageType) return;

    // Clé unique combinant l'ID du type d'âge et le statut "hors chambre"
    const key = `${price.ageTypeId}-${ageType.outsideParentRoom || false}`;

    // Créer une nouvelle ligne si elle n'existe pas
    if (!groupedByType[key]) {
      groupedByType[key] = {
        id: uuidv4(),
        ageTypeId: price.ageTypeId,
        positions: {},
        singleRoomSupplements: {},
        singleRoomFixedSupplements: {},
      };
    }

    // Ajouter le prix à la position correspondante
    groupedByType[key].positions[price.position] = price.price;

    // Ajouter le supplément chambre individuelle (pourcentage) si présent
    if (price.singleRoomSupplement) {
      groupedByType[key].singleRoomSupplements[price.position] =
        price.singleRoomSupplement;
    }

    // Ajouter le supplément chambre individuelle (valeur fixe) si présent
    if (price.singleRoomFixedSupplement) {
      groupedByType[key].singleRoomFixedSupplements![price.position] =
        price.singleRoomFixedSupplement;
    }
  });

  // Répartir les lignes dans les bonnes sections et calculer les positions max
  Object.values(groupedByType).forEach((row) => {
    const ageType = ageTypes.find((at) => at.id === row.ageTypeId);
    if (!ageType) return;

    let section: keyof PricingTableData;
    const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

    // Déterminer la section appropriée selon le type de base
    if (ageType.baseType === ADULT) {
      section = "adults";
      tableData.adults.push(row);
    } else if (ageType.baseType === BABY) {
      section = "babies";
      tableData.babies.push(row);
    } else if (
      (ageType.baseType === CHILD || ageType.baseType === ADOLESCENT) &&
      ageType.outsideParentRoom
    ) {
      section = "childrenOutside";
      tableData.childrenOutside.push(row);
    } else if (ageType.baseType === CHILD || ageType.baseType === ADOLESCENT) {
      section = "children";
      tableData.children.push(row);
    } else {
      return;
    }

    // Calculer le nombre maximum de positions pour cette section
    Object.keys(row.positions).forEach((pos) => {
      const position = parseInt(pos);
      if (position > maxPositions[section]) {
        maxPositions[section] = position;
      }
    });
  });

  return { data: tableData, maxPositions };
};

/**
 * Hook personnalisé pour gérer la logique du tableau de tarification
 * Fournit toutes les fonctionnalités nécessaires pour manipuler les données de tarification
 * organisées par type d'âge et position
 */
export const usePricingTable = ({
  ageTypes,
  roomPricing,
  onUpdatePricing,
}: UsePricingTableProps) => {
  // Initialisation des données basée sur les données existantes
  const initialData = useMemo(
    () => initializeTableData(roomPricing, ageTypes),
    [roomPricing, ageTypes]
  );

  // État principal contenant toutes les données du tableau organisées par section
  const [tableData, setTableData] = useState<PricingTableData>(
    initialData.data
  );

  // État pour suivre le nombre maximum de positions (colonnes) par section
  const [maxPositions, setMaxPositions] = useState<Record<string, number>>(
    initialData.maxPositions
  );

  // Ref pour éviter de notifier le parent lors du premier rendu
  const isFirstRender = useRef(true);

  // Effet pour synchroniser les changements avec le composant parent
  useEffect(() => {
    // Ignorer le premier rendu pour éviter une notification inutile
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Convertir les données du tableau en format attendu par le parent
    const newPrices = convertToAgeTypePrices(tableData);
    onUpdatePricing(newPrices);
  }, [tableData]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Obtient la liste des types d'âge disponibles pour la sélection
   * Filtre les types déjà utilisés et optionnellement par type de base
   * @param currentAgeTypeId - ID du type d'âge actuellement sélectionné (à exclure du filtre)
   * @param filterByBaseType - Type de base pour filtrer les options (adulte, enfant, bébé)
   * @returns Liste des types d'âge disponibles
   */
  const getAvailableAgeTypes = useCallback(
    (currentAgeTypeId?: string | null, filterByBaseType?: BaseType) => {
      // Collecter tous les IDs de types d'âge déjà utilisés
      const usedAgeTypeIds = new Set<string>();
      const allRows = [
        ...tableData.adults,
        ...tableData.children,
        ...tableData.childrenOutside,
        ...tableData.babies,
      ];

      // Parcourir toutes les lignes pour identifier les types déjà utilisés
      allRows.forEach((row) => {
        if (row.ageTypeId && row.ageTypeId !== currentAgeTypeId) {
          usedAgeTypeIds.add(row.ageTypeId);
        }
      });

      // Filtrer les types d'âge disponibles
      return ageTypes.filter((ageType) => {
        // Appliquer le filtre par type de base si fourni
        if (filterByBaseType) {
          const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

          if (filterByBaseType === ADULT && ageType.baseType !== ADULT) {
            return false;
          }
          if (filterByBaseType === BABY && ageType.baseType !== BABY) {
            return false;
          }
          if (
            (filterByBaseType === CHILD || filterByBaseType === ADOLESCENT) &&
            ageType.baseType !== CHILD &&
            ageType.baseType !== ADOLESCENT
          ) {
            return false;
          }
        }

        // Vérifier si le type n'est pas déjà utilisé
        return !usedAgeTypeIds.has(ageType.id);
      });
    },
    [ageTypes, tableData]
  );

  /**
   * Convertit les données du tableau en format AgeTypePrice[] pour le parent
   * Transforme la structure organisée en liste plate de prix par type d'âge et position
   * @param data - Données du tableau organisées par section
   * @returns Liste des prix par type d'âge et position
   */
  const convertToAgeTypePrices = useCallback(
    (data: PricingTableData): AgeTypePrice[] => {
      const prices: AgeTypePrice[] = [];

      // Combiner toutes les lignes de toutes les sections
      const allRows = [
        ...data.adults,
        ...data.children,
        ...data.childrenOutside,
        ...data.babies,
      ];

      // Parcourir chaque ligne et extraire les prix par position
      allRows.forEach((row) => {
        if (!row.ageTypeId) return;

        // Pour chaque position de cette ligne, créer un objet AgeTypePrice
        Object.entries(row.positions).forEach(([position, price]) => {
          const posNum = parseInt(position);
          prices.push({
            ageTypeId: row.ageTypeId!,
            price: price || 0,
            position: posNum,
            singleRoomSupplement:
              row.singleRoomSupplements?.[posNum] || undefined,
            singleRoomFixedSupplement:
              row.singleRoomFixedSupplements?.[posNum] || undefined,
          });
        });
      });

      return prices;
    },
    []
  );

  /**
   * Ajoute une nouvelle ligne vide à la section spécifiée
   * @param section - Section où ajouter la ligne (adults, children, etc.)
   */
  const addRow = useCallback((section: keyof PricingTableData) => {
    setTableData((prev) => ({
      ...prev,
      [section]: [
        ...prev[section],
        {
          id: uuidv4(),
          ageTypeId: null,
          positions: {},
          singleRoomSupplements: {},
          singleRoomFixedSupplements: {},
        },
      ],
    }));
  }, []);

  /**
   * Supprime une ligne spécifique d'une section
   * @param section - Section contenant la ligne à supprimer
   * @param index - Index de la ligne à supprimer
   */
  const deleteRow = useCallback(
    (section: keyof PricingTableData, index: number) => {
      setTableData((prev) => ({
        ...prev,
        [section]: prev[section].filter((_, i) => i !== index),
      }));
    },
    []
  );

  /**
   * Met à jour la valeur d'une cellule dans le tableau
   * Gère les changements de type d'âge et les prix par position
   * @param section - Section contenant la cellule
   * @param rowIndex - Index de la ligne
   * @param columnKey - Clé de la colonne (ageType ou position_X)
   * @param value - Nouvelle valeur
   */
  const updateCell = useCallback(
    (
      section: keyof PricingTableData,
      rowIndex: number,
      columnKey: string,
      value: string | number | boolean | null
    ) => {
      setTableData((prev) => {
        const newData = { ...prev };

        // Gestion du changement de type d'âge
        if (columnKey === "ageType") {
          const row = { ...newData[section][rowIndex] };

          if (value) {
            // Trouver le type d'âge sélectionné
            const selectedAgeType = ageTypes.find((at) => at.id === value);
            if (!selectedAgeType) return prev;

            // Déterminer la section cible pour ce type d'âge
            const targetSection = determineTargetSection(selectedAgeType);

            // Mettre à jour les données de la ligne
            row.ageTypeId = value as string;
            row.positions = {}; // Réinitialiser les positions lors du changement de type

            // Déplacer la ligne vers une autre section si nécessaire
            if (targetSection !== section) {
              newData[section] = newData[section].filter(
                (_, i) => i !== rowIndex
              );
              newData[targetSection] = [...newData[targetSection], row];
            } else {
              newData[section][rowIndex] = row;
            }
          } else {
            // Effacer la sélection du type d'âge
            row.ageTypeId = null;
            row.positions = {};
            newData[section][rowIndex] = row;
          }
        }
        // Gestion de la mise à jour du prix d'une position (efface les suppléments pour adulte individuel)
        else if (columnKey.startsWith("position_")) {
          const row = { ...newData[section][rowIndex] };
          const position = parseInt(columnKey.split("_")[1]);

          // Convertir la valeur en nombre et mettre à jour le prix de la position
          const price =
            typeof value === "string"
              ? parseFloat(value) || 0
              : (value as number);

          // Effacer les suppléments si on entre un prix (exclusion mutuelle)
          if (price > 0) {
            row.singleRoomSupplements[position] = 0;
            if (row.singleRoomFixedSupplements) {
              row.singleRoomFixedSupplements[position] = 0;
            }
          }

          row.positions[position] = price;
          newData[section][rowIndex] = row;
        }
        // Gestion de la mise à jour du supplément chambre individuelle % (efface prix et fixe)
        else if (columnKey.startsWith("supplement_")) {
          const row = { ...newData[section][rowIndex] };
          const position = parseInt(columnKey.split("_")[1]);
          const supplement =
            typeof value === "string"
              ? parseFloat(value) || 0
              : (value as number);

          // Effacer le prix et le supplément fixe si on entre un % (exclusion mutuelle)
          if (supplement > 0) {
            row.positions[position] = 0;
            if (row.singleRoomFixedSupplements) {
              row.singleRoomFixedSupplements[position] = 0;
            }
          }

          row.singleRoomSupplements[position] = supplement;
          newData[section][rowIndex] = row;
        }
        // Gestion de la mise à jour du supplément chambre individuelle fixe (efface prix et %)
        else if (columnKey.startsWith("fixedSupplement_")) {
          const row = { ...newData[section][rowIndex] };
          const position = parseInt(columnKey.split("_")[1]);
          const fixedSupplement =
            typeof value === "string"
              ? parseFloat(value) || 0
              : (value as number);

          // Effacer le prix et le supplément % si on entre un fixe (exclusion mutuelle)
          if (fixedSupplement > 0) {
            row.positions[position] = 0;
            row.singleRoomSupplements[position] = 0;
          }

          if (!row.singleRoomFixedSupplements) {
            row.singleRoomFixedSupplements = {};
          }
          row.singleRoomFixedSupplements[position] = fixedSupplement;
          newData[section][rowIndex] = row;
        }

        return newData;
      });
    },
    [ageTypes]
  );

  /**
   * Fonction utilitaire pour déterminer à quelle section appartient un type d'âge
   * @param ageType - Type d'âge à analyser
   * @returns Clé de la section appropriée
   */
  const determineTargetSection = (
    ageType: AgeTypeFormData
  ): keyof PricingTableData => {
    const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

    if (ageType.baseType === ADULT) return "adults";
    if (ageType.baseType === BABY) return "babies";
    if (
      (ageType.baseType === CHILD || ageType.baseType === ADOLESCENT) &&
      ageType.outsideParentRoom
    ) {
      return "childrenOutside";
    }
    if (ageType.baseType === CHILD || ageType.baseType === ADOLESCENT) {
      return "children";
    }

    // Par défaut, placer dans la section adultes si le type ne correspond à rien
    return "adults";
  };

  /**
   * Ajoute une nouvelle position (colonne) pour une section spécifique
   * @param section - Section à laquelle ajouter une position
   */
  const addPosition = useCallback((section: keyof PricingTableData) => {
    setMaxPositions((prev) => ({
      ...prev,
      [section]: prev[section] + 1,
    }));
  }, []);

  /**
   * Supprime la dernière position (colonne) d'une section spécifique
   * Met également à jour toutes les lignes pour supprimer les prix de cette position
   * @param section - Section de laquelle supprimer une position
   */
  const removePosition = useCallback(
    (section: keyof PricingTableData) => {
      // Réduire le nombre maximum de positions si possible
      setMaxPositions((prev) => {
        const newMaxPositions = { ...prev };
        if (newMaxPositions[section] > 1) {
          newMaxPositions[section] = newMaxPositions[section] - 1;
        }
        return newMaxPositions;
      });

      // Supprimer les prix de la position supprimée de toutes les lignes
      setTableData((prev) => {
        const newData = { ...prev };
        const lastPosition = maxPositions[section];

        newData[section] = newData[section].map((row) => {
          const newRow = { ...row };
          if (newRow.positions[lastPosition]) {
            const newPositions = { ...newRow.positions };
            delete newPositions[lastPosition];
            newRow.positions = newPositions;
          }
          return newRow;
        });

        return newData;
      });
    },
    [maxPositions]
  );

  /**
   * Duplique une ligne existante avec un nouveau type d'âge similaire
   * Utile pour créer rapidement des lignes pour différents enfants/adolescents
   * @param section - Section contenant la ligne à dupliquer
   * @param rowIndex - Index de la ligne à dupliquer
   */
  const duplicateRow = useCallback(
    (section: keyof PricingTableData, rowIndex: number) => {
      setTableData((prev) => {
        const sourceRow = prev[section][rowIndex];
        if (!sourceRow.ageTypeId) return prev;

        // Trouver le type d'âge source
        const sourceAgeType = ageTypes.find(
          (at) => at.id === sourceRow.ageTypeId
        );
        if (!sourceAgeType) return prev;

        // Chercher le prochain type d'âge enfant/ado disponible du même type de base
        const availableTypes = getAvailableAgeTypes(
          null,
          sourceAgeType.baseType as BaseType
        );
        const [, CHILD, ADOLESCENT] = CLIENT_TYPE_OPTIONS;
        const nextAgeType = availableTypes.find(
          (at) => at.baseType === CHILD || at.baseType === ADOLESCENT
        );

        if (!nextAgeType) return prev;

        // Créer une nouvelle ligne avec les mêmes prix mais un type d'âge différent
        const newRow: PricingTableRow = {
          id: uuidv4(),
          ageTypeId: nextAgeType.id,
          positions: { ...sourceRow.positions },
          singleRoomSupplements: { ...sourceRow.singleRoomSupplements },
          singleRoomFixedSupplements: { ...sourceRow.singleRoomFixedSupplements },
        };

        return {
          ...prev,
          [section]: [...prev[section], newRow],
        };
      });
    },
    [ageTypes, getAvailableAgeTypes]
  );

  /**
   * Génère un label lisible pour une position donnée selon le type de base
   * @param position - Numéro de la position (1, 2, 3, etc.)
   * @param baseType - Type de base (adulte, enfant, bébé)
   * @returns Label formaté (ex: "1er adulte", "2ème enfant")
   */
  const getPositionLabel = useCallback(
    (position: number, baseType: BaseType): string => {
      const ordinal = position === 1 ? "1er" : `${position}ème`;

      const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

      // Adapter le label selon le type de base
      switch (baseType) {
        case ADULT:
          return `${ordinal} adulte`;
        case CHILD:
        case ADOLESCENT:
          return `${ordinal} enfant`;
        case BABY:
          return `${ordinal} bébé`;
        default:
          return ordinal;
      }
    },
    []
  );

  // Retourner toutes les fonctions et données nécessaires au composant
  return {
    tableData,
    maxPositions,
    getAvailableAgeTypes,
    addRow,
    deleteRow,
    updateCell,
    addPosition,
    removePosition,
    duplicateRow,
    getPositionLabel,
  };
};
