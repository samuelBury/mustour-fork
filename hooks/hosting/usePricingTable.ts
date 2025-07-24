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

// Fonction utilitaire pour initialiser les données du tableau
const initializeTableData = (
  roomPricing: RoomPricing,
  ageTypes: AgeTypeFormData[]
): { data: PricingTableData; maxPositions: Record<string, number> } => {
  const tableData: PricingTableData = {
    adults: [],
    children: [],
    childrenOutside: [],
    babies: [],
  };

  const maxPositions: Record<string, number> = {
    adults: 1,
    children: 1,
    childrenOutside: 1,
    babies: 1,
  };

  const groupedByType: Record<string, PricingTableRow> = {};

  roomPricing.ageTypePrices.forEach((price) => {
    const ageType = ageTypes.find((at) => at.id === price.ageTypeId);
    if (!ageType) return;

    const key = `${price.ageTypeId}-${ageType.outsideParentRoom || false}`;

    if (!groupedByType[key]) {
      groupedByType[key] = {
        id: uuidv4(),
        ageTypeId: price.ageTypeId,
        positions: {},
      };
    }

    groupedByType[key].positions[price.position] = price.price;
  });

  // Répartir dans les bons tableaux et calculer les positions max
  Object.values(groupedByType).forEach((row) => {
    const ageType = ageTypes.find((at) => at.id === row.ageTypeId);
    if (!ageType) return;

    let section: keyof PricingTableData;
    const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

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

    // Calculer le max pour cette section
    Object.keys(row.positions).forEach((pos) => {
      const position = parseInt(pos);
      if (position > maxPositions[section]) {
        maxPositions[section] = position;
      }
    });
  });

  return { data: tableData, maxPositions };
};

export const usePricingTable = ({
  ageTypes,
  roomPricing,
  onUpdatePricing,
}: UsePricingTableProps) => {
  // État initial basé sur les données existantes
  const initialData = useMemo(
    () => initializeTableData(roomPricing, ageTypes),
    [roomPricing, ageTypes]
  );

  const [tableData, setTableData] = useState<PricingTableData>(
    initialData.data
  );
  const [maxPositions, setMaxPositions] = useState<Record<string, number>>(
    initialData.maxPositions
  );

  // Utiliser un ref pour savoir si c'est la première fois
  const isFirstRender = useRef(true);

  // Synchroniser avec le parent après les changements
  useEffect(() => {
    // Ne pas notifier lors du premier rendu
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Notifier le parent des changements
    const newPrices = convertToAgeTypePrices(tableData);
    onUpdatePricing(newPrices);
  }, [tableData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Get available age types for selection
  // Filters out already used age types and optionally filters by base type
  const getAvailableAgeTypes = useCallback(
    (currentAgeTypeId?: string | null, filterByBaseType?: BaseType) => {
      // Collect all used age type IDs except the current one
      const usedAgeTypeIds = new Set<string>();
      const allRows = [
        ...tableData.adults,
        ...tableData.children,
        ...tableData.childrenOutside,
        ...tableData.babies,
      ];

      allRows.forEach((row) => {
        if (row.ageTypeId && row.ageTypeId !== currentAgeTypeId) {
          usedAgeTypeIds.add(row.ageTypeId);
        }
      });

      // Filter available age types
      return ageTypes.filter((ageType) => {
        // Apply base type filter if provided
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

        // Check if already used
        return !usedAgeTypeIds.has(ageType.id);
      });
    },
    [ageTypes, tableData]
  );

  // Convertir les données du tableau en AgeTypePrice[]
  const convertToAgeTypePrices = useCallback(
    (data: PricingTableData): AgeTypePrice[] => {
      const prices: AgeTypePrice[] = [];

      const allRows = [
        ...data.adults,
        ...data.children,
        ...data.childrenOutside,
        ...data.babies,
      ];

      allRows.forEach((row) => {
        if (!row.ageTypeId) return;

        Object.entries(row.positions).forEach(([position, price]) => {
          prices.push({
            ageTypeId: row.ageTypeId!,
            price: price || 0,
            position: parseInt(position),
          });
        });
      });

      return prices;
    },
    []
  );

  // Ajouter une ligne
  const addRow = useCallback((section: keyof PricingTableData) => {
    setTableData((prev) => ({
      ...prev,
      [section]: [
        ...prev[section],
        {
          id: uuidv4(),
          ageTypeId: null,
          positions: {},
        },
      ],
    }));
  }, []);

  // Supprimer une ligne
  const deleteRow = useCallback(
    (section: keyof PricingTableData, index: number) => {
      setTableData((prev) => ({
        ...prev,
        [section]: prev[section].filter((_, i) => i !== index),
      }));
    },
    []
  );

  // Update a cell value in the table
  const updateCell = useCallback(
    (
      section: keyof PricingTableData,
      rowIndex: number,
      columnKey: string,
      value: string | number | boolean | null
    ) => {
      setTableData((prev) => {
        const newData = { ...prev };

        // Handle age type selection change
        if (columnKey === "ageType") {
          const row = { ...newData[section][rowIndex] };

          if (value) {
            const selectedAgeType = ageTypes.find((at) => at.id === value);
            if (!selectedAgeType) return prev;

            // Determine the correct section for this age type
            const targetSection = determineTargetSection(selectedAgeType);

            // Update row data
            row.ageTypeId = value as string;
            row.positions = {}; // Reset positions when changing age type

            // Move row to different section if needed
            if (targetSection !== section) {
              newData[section] = newData[section].filter(
                (_, i) => i !== rowIndex
              );
              newData[targetSection] = [...newData[targetSection], row];
            } else {
              newData[section][rowIndex] = row;
            }
          } else {
            // Clear age type selection
            row.ageTypeId = null;
            row.positions = {};
            newData[section][rowIndex] = row;
          }
        }
        // Handle position price update
        else if (columnKey.startsWith("position_")) {
          const row = { ...newData[section][rowIndex] };
          const position = parseInt(columnKey.split("_")[1]);

          // Convert value to number and update position price
          const price =
            typeof value === "string"
              ? parseFloat(value) || 0
              : (value as number);
          row.positions[position] = price;
          newData[section][rowIndex] = row;
        }

        return newData;
      });
    },
    [ageTypes]
  );

  // Helper function to determine which section an age type belongs to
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

    // Default to adults if base type doesn't match any known type
    return "adults";
  };

  // Add a position (column) for a specific section
  const addPosition = useCallback((section: keyof PricingTableData) => {
    setMaxPositions((prev) => ({
      ...prev,
      [section]: prev[section] + 1,
    }));
  }, []);

  // Remove the last position (column) for a specific section
  const removePosition = useCallback(
    (section: keyof PricingTableData) => {
      setMaxPositions((prev) => {
        const newMaxPositions = { ...prev };
        if (newMaxPositions[section] > 1) {
          newMaxPositions[section] = newMaxPositions[section] - 1;
        }
        return newMaxPositions;
      });

      // Also remove the prices for the removed position from all rows in this section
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

  // Dupliquer une ligne (pour enfants)
  const duplicateRow = useCallback(
    (section: keyof PricingTableData, rowIndex: number) => {
      setTableData((prev) => {
        const sourceRow = prev[section][rowIndex];
        if (!sourceRow.ageTypeId) return prev;

        const sourceAgeType = ageTypes.find(
          (at) => at.id === sourceRow.ageTypeId
        );
        if (!sourceAgeType) return prev;

        // Trouver le prochain type d'âge enfant/ado disponible
        const availableTypes = getAvailableAgeTypes(
          null,
          sourceAgeType.baseType as BaseType
        );
        const [, CHILD, ADOLESCENT] = CLIENT_TYPE_OPTIONS;
        const nextAgeType = availableTypes.find(
          (at) => at.baseType === CHILD || at.baseType === ADOLESCENT
        );

        if (!nextAgeType) return prev;

        const newRow: PricingTableRow = {
          id: uuidv4(),
          ageTypeId: nextAgeType.id,
          positions: { ...sourceRow.positions },
        };

        return {
          ...prev,
          [section]: [...prev[section], newRow],
        };
      });
    },
    [ageTypes, getAvailableAgeTypes]
  );

  // Obtenir le label de position
  const getPositionLabel = useCallback(
    (position: number, baseType: BaseType): string => {
      const ordinals = [
        "1er",
        "2ème",
        "3ème",
        "4ème",
        "5ème",
        "6ème",
        "7ème",
        "8ème",
        "9ème",
        "10ème",
      ];
      const ordinal = ordinals[position - 1] || `${position}ème`;

      const [ADULT, CHILD, ADOLESCENT, BABY] = CLIENT_TYPE_OPTIONS;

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
