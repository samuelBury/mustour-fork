import React, { useMemo, useCallback } from "react";
import { Plus, Copy, Trash2, Minus } from "lucide-react";
import { usePricingTable } from "@/hooks/hosting/usePricingTable";
import { getAgeTypeRowStyle } from "@/utils/ageTypeColors";
import Button from "@/components/Button";
import { TableForm } from "@/components/Form/TableForm";
import { Column } from "@/types";
import {
  AgeTypeFormData,
  RoomPricing,
  AgeTypePrice,
  PricingTableRow,
} from "@/types/hostingPricing";
import { CLIENT_TYPE_OPTIONS, BaseType, ICON_OPTIONS } from "@/types/age-types";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Image from "@/components/Image/Image";

interface PricingTableDisplayProps {
  ageTypes: AgeTypeFormData[];
  roomPricing: RoomPricing;
  onUpdatePricing: (ageTypePrices: AgeTypePrice[]) => void;
}

const PricingTableDisplay: React.FC<PricingTableDisplayProps> = ({
  ageTypes,
  roomPricing,
  onUpdatePricing,
}) => {
  const {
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
  } = usePricingTable({ ageTypes, roomPricing, onUpdatePricing });

  // Déterminer quelles sections afficher
  const activeSections = useMemo(() => {
    const sections: Array<{
      key: keyof typeof tableData;
      title: string;
      icon: string;
      data: PricingTableRow[];
    }> = [];

    if (tableData.adults.length > 0) {
      sections.push({
        key: "adults",
        title: "Adultes",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Adulte")?.value,
        data: tableData.adults,
      });
    }

    if (tableData.children.length > 0) {
      sections.push({
        key: "children",
        title: "Enfants / Adolescents (dans la chambre)",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Enfant")?.value,
        data: tableData.children,
      });
    }

    if (tableData.childrenOutside.length > 0) {
      sections.push({
        key: "childrenOutside",
        title: "Enfants / Adolescents (hors chambre parents)",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Enfant")?.value,
        data: tableData.childrenOutside,
      });
    }

    if (tableData.babies.length > 0) {
      sections.push({
        key: "babies",
        title: "Bébés",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Bébé")?.value,
        data: tableData.babies,
      });
    }

    return sections;
  }, [tableData]);

  // Générer les colonnes pour le tableau
  // Fonction pour déterminer le type de base selon la section
  const getSectionBaseType = useCallback(
    (
      sectionKey: keyof typeof tableData,
      hasAgeTypeId: boolean
    ): BaseType | undefined => {
      if (!hasAgeTypeId) return undefined; // Show all types for empty rows

      if (sectionKey === "adults") return CLIENT_TYPE_OPTIONS[0]; // "adulte"
      if (sectionKey === "babies") return CLIENT_TYPE_OPTIONS[3]; // "bébé"
      if (sectionKey === "children" || sectionKey === "childrenOutside") {
        return CLIENT_TYPE_OPTIONS[1]; // "enfant"
      }
      return undefined;
    },
    []
  );

  // Fonction pour créer la cellule de sélection du type d'âge
  const createAgeTypeCell = useCallback(
    (sectionKey: keyof typeof tableData) => {
      return (row: PricingTableRow, rowIndex: number) => {
        const availableTypes = getAvailableAgeTypes(
          row.ageTypeId,
          getSectionBaseType(sectionKey, !!row.ageTypeId)
        );

        return (
          <div className="flex items-center gap-2 w-full">
            <Select
              className="flex-1 border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 "
              value={row.ageTypeId || ""}
              onChange={(e) =>
                updateCell(
                  sectionKey,
                  rowIndex,
                  "ageType",
                  e.target.value || null
                )
              }
              options={[
                { value: "", label: "-- Sélectionner --" },
                ...availableTypes.map((ageType) => ({
                  value: ageType.id,
                  label: `${ageType.label} (${ageType.minAge}-${
                    ageType.maxAge
                  } ans)${
                    ageType.outsideParentRoom ? " - Hors chambre parents" : ""
                  }`,
                })),
              ]}
            />

            {row.ageTypeId && (maxPositions[sectionKey] || 1) < 10 && (
              <Button
                variant="transparent"
                size="sm"
                onClick={() => addPosition(sectionKey)}
                className="p-1"
                title="Ajouter une position"
              >
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>
        );
      };
    },
    [
      getAvailableAgeTypes,
      getSectionBaseType,
      updateCell,
      addPosition,
      maxPositions,
    ]
  );

  // Fonction pour créer l'en-tête des colonnes de position
  const createPositionHeader = useCallback(
    (sectionKey: keyof typeof tableData, position: number) => {
      const sectionMaxPositions = maxPositions[sectionKey] || 1;

      return (
        <div className="flex items-center justify-center gap-2">
          <span>
            {position}
            {position === 1 ? "er" : "ème"}
          </span>
          {sectionMaxPositions > 1 && position === sectionMaxPositions && (
            <Button
              variant="transparent"
              size="sm"
              onClick={() => removePosition(sectionKey)}
              className="p-0.5"
              title="Supprimer cette colonne"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      );
    },
    [maxPositions, removePosition]
  );

  // Fonction pour créer la cellule de prix pour une position
  const createPositionCell = useCallback(
    (sectionKey: keyof typeof tableData, position: number) => {
      return (row: PricingTableRow, rowIndex: number) => {
        if (!row.ageTypeId) return null;

        const currentAgeType = ageTypes.find((at) => at.id === row.ageTypeId);
        const baseType = currentAgeType?.baseType as BaseType;

        return (
          <div className="flex flex-col items-center">
            <Input
              type="number"
              min="0"
              step="0.01"
              className="w-full border-gray-300 border-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-center"
              value={row.positions[position] || ""}
              onChange={(e) =>
                updateCell(
                  sectionKey,
                  rowIndex,
                  `position_${position}`,
                  e.target.value
                )
              }
              placeholder="0.00"
            />
            <div className="text-xs text-gray-500 mt-1">
              {getPositionLabel(position, baseType)}
            </div>
          </div>
        );
      };
    },
    [ageTypes, updateCell, getPositionLabel]
  );

  // Fonction pour créer la colonne du type d'âge
  const createAgeTypeColumn = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow> => {
      return {
        key: "ageType",
        header: "Type d'âge",
        cell: createAgeTypeCell(sectionKey),
      };
    },
    [createAgeTypeCell]
  );

  // Fonction pour créer les colonnes de position
  const createPositionColumns = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow>[] => {
      const columns: Column<PricingTableRow>[] = [];
      const sectionMaxPositions = maxPositions[sectionKey] || 1;

      for (let i = 1; i <= sectionMaxPositions; i++) {
        columns.push({
          key: `position_${i}`,
          header: createPositionHeader(sectionKey, i),
          cell: createPositionCell(sectionKey, i),
        });
      }

      return columns;
    },
    [maxPositions, createPositionHeader, createPositionCell]
  );

  // Générer les colonnes pour le tableau
  const generateColumns = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow>[] => {
      const columns: Column<PricingTableRow>[] = [];

      // Ajouter la colonne du type d'âge
      columns.push(createAgeTypeColumn(sectionKey));

      // Ajouter les colonnes de position
      columns.push(...createPositionColumns(sectionKey));

      return columns;
    },
    [createAgeTypeColumn, createPositionColumns]
  );

  // Fonction pour obtenir le style d'une ligne
  const getRowStyle = useCallback(
    (row: PricingTableRow): React.CSSProperties => {
      if (!row.ageTypeId) return {};
      const ageType = ageTypes.find((at) => at.id === row.ageTypeId);
      return getAgeTypeRowStyle(ageType);
    },
    [ageTypes]
  );

  // Actions pour chaque ligne
  const renderActions = useCallback(
    (sectionKey: keyof typeof tableData) => {
      const actions = (row: PricingTableRow, rowIndex: number) => {
        const currentAgeType = row.ageTypeId
          ? ageTypes.find((at) => at.id === row.ageTypeId)
          : null;
        const isChildType =
          currentAgeType &&
          (currentAgeType.baseType === CLIENT_TYPE_OPTIONS[1] || // "enfant"
            currentAgeType.baseType === CLIENT_TYPE_OPTIONS[2]); // "adolescent"

        return (
          <div className="flex items-center gap-2">
            {isChildType && row.ageTypeId && (
              <Button
                variant="transparent"
                size="sm"
                onClick={() => duplicateRow(sectionKey, rowIndex)}
                title="Dupliquer avec le prochain type d'âge enfant"
              >
                <Copy className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="transparent"
              size="sm"
              onClick={() => deleteRow(sectionKey, rowIndex)}
              className="text-red-600 hover:text-red-800"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      };
      return actions;
    },
    [ageTypes, duplicateRow, deleteRow]
  );

  return (
    <div className="space-y-6 overflow-auto max-h-[calc(100vh-300px)]">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Tarification par type d'âge
        </h3>
      </div>

      {activeSections.length === 0 ? (
        // Tableau unique initial
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <TableForm
            columns={generateColumns("adults")}
            data={[]}
            onAdd={() => addRow("adults")}
            getRowStyle={getRowStyle}
            classNames={{
              tableClassName: "w-full",
              headerClassName: "bg-blue-600 text-white",
              cellClassName: "border-gray-200",
              addButtonClassName: "mt-4 w-full border-dashed",
            }}
            addButtonText="Ajouter un type d'âge"
          />
        </div>
      ) : (
        // Tableaux séparés par type
        activeSections.map((section) => (
          <div
            key={section.key}
            className="bg-white rounded-lg shadow-sm border border-gray-200"
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <span className="text-2xl">
                  <Image
                    src={section.icon}
                    alt={section.title}
                    width={24}
                    height={24}
                  />
                </span>
                <h4 className="text-lg font-semibold text-gray-900">
                  {section.title}
                </h4>
              </div>
            </div>

            <div className="p-4">
              <TableForm
                columns={generateColumns(section.key)}
                data={section.data}
                onAdd={() => addRow(section.key)}
                onRemove={(index) => deleteRow(section.key, index)}
                actions={renderActions(section.key)}
                getRowStyle={getRowStyle}
                classNames={{
                  tableClassName: "w-full",
                  headerClassName:
                    section.key === "adults"
                      ? "bg-blue-600 text-white"
                      : section.key === "children"
                      ? "bg-green-600 text-white"
                      : section.key === "childrenOutside"
                      ? "bg-orange-600 text-white"
                      : "bg-pink-600 text-white",
                  cellClassName: "border-gray-200 text-center",
                  addButtonClassName: "mt-4 w-full border-dashed",
                }}
                addButtonText={`Ajouter un ${
                  section.key === "adults"
                    ? "adulte"
                    : section.key === "children" ||
                      section.key === "childrenOutside"
                    ? "enfant/adolescent"
                    : "bébé"
                }`}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default PricingTableDisplay;
