import React, { useMemo, useCallback, useState } from "react";
import { Plus, Copy, Trash2 } from "lucide-react";
import { usePricingTable } from "@/hooks/hosting/usePricingTable";
import { AGE_TYPE_COLORS, getAgeTypeRowStyle } from "@/utils/ageTypeColors";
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
import { ParamSettingLink } from "@/components/Links";
import { getPriceForAgeType } from "@/hooks/hosting/usePreloadPurchasePricing";
import type { PreloadPurchasePricingState } from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";

interface PricingTableDisplayProps {
  ageTypes: AgeTypeFormData[];
  roomPricing: RoomPricing;
  onUpdatePricing: (ageTypePrices: AgeTypePrice[]) => void;
  purchasePricingData?: PreloadPurchasePricingState;
  currentDate?: Date | string;
  pricingType?: PricingType;
}

/**
 * Composant d'affichage du tableau de tarification par type d'âge
 *
 * Ce composant permet de gérer la tarification des chambres d'hébergement selon différents critères :
 * - Types d'âge (adulte, enfant, adolescent, bébé)
 * - Positions dans la chambre (1er, 2ème, 3ème occupant, etc.)
 * - Statut "hors chambre parents" pour les enfants/adolescents
 *
 * Le tableau est organisé en sections distinctes pour chaque catégorie d'âge,
 * avec des colonnes dynamiques pour les différentes positions d'occupation.
 */
const PricingTableDisplay: React.FC<PricingTableDisplayProps> = ({
  ageTypes,
  roomPricing,
  onUpdatePricing,
  purchasePricingData,
  currentDate,
  pricingType,
}) => {
  // Hook personnalisé qui gère toute la logique métier du tableau de tarification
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

  const [activeAddSelect, setActiveAddSelect] = useState<string | null>(null);

  /**
   * Récupère le prix du 1er adulte chambre double pour une position donnée
   * Utilisé pour calculer le prix de l'adulte individuel en fonction du %
   */
  const getFirstDoubleAdultPrice = useCallback(
    (position: number): number | null => {
      for (const row of tableData.adults) {
        const ageType = ageTypes.find((at) => at.id === row.ageTypeId);
        if (ageType && !ageType.isSingleRoom && row.positions[position]) {
          return row.positions[position];
        }
      }
      return null;
    },
    [tableData.adults, ageTypes]
  );

  /**
   * Détermine quelles sections du tableau afficher selon les données disponibles
   * Chaque section correspond à une catégorie d'âge avec son icône et ses données
   * Les sections vides ne sont pas affichées pour éviter l'encombrement
   */
  const activeSections = useMemo(() => {
    const sections: Array<{
      key: keyof typeof tableData;
      title: string;
      icon: string;
      data: PricingTableRow[];
    }> = [];

    // Section adultes - affichée si des données adultes existent
    if (tableData.adults.length > 0) {
      sections.push({
        key: "adults",
        title: "Adultes",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Adulte")?.value,
        data: tableData.adults,
      });
    }

    // Section enfants/adolescents dans la chambre des parents
    if (tableData.children.length > 0) {
      sections.push({
        key: "children",
        title: "Enfants / Adolescents (dans la chambre)",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Enfant")?.value,
        data: tableData.children,
      });
    }

    // Section enfants/adolescents hors chambre des parents (tarification différente)
    if (tableData.childrenOutside.length > 0) {
      sections.push({
        key: "childrenOutside",
        title: "Enfants / Adolescents (hors chambre parents)",
        icon: ICON_OPTIONS.find((icon) => icon.label === "Enfant")?.value,
        data: tableData.childrenOutside,
      });
    }

    // Section bébés - généralement gratuits ou tarif réduit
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

  /**
   * Détermine le type de base autorisé pour une section donnée
   * Utilisé pour filtrer les types d'âge disponibles dans le sélecteur
   *
   * @param sectionKey - Clé de la section (adults, children, etc.)
   * @param hasAgeTypeId - Si la ligne a déjà un type d'âge sélectionné
   * @returns Le type de base correspondant ou undefined pour afficher tous les types
   */
  const getSectionBaseType = useCallback(
    (
      sectionKey: keyof typeof tableData,
      hasAgeTypeId: boolean
    ): BaseType | undefined => {
      if (!hasAgeTypeId) return undefined; // Afficher tous les types pour les lignes vides

      if (sectionKey === "adults") return CLIENT_TYPE_OPTIONS[0]; // "adulte"
      if (sectionKey === "babies") return CLIENT_TYPE_OPTIONS[3]; // "bébé"
      if (sectionKey === "children" || sectionKey === "childrenOutside") {
        return CLIENT_TYPE_OPTIONS[1]; // "enfant"
      }
      return undefined;
    },
    []
  );

  /**
   * Crée la cellule de sélection du type d'âge pour une section donnée
   * Inclut un sélecteur filtré et un bouton pour ajouter des positions
   *
   * @param sectionKey - Clé de la section pour laquelle créer la cellule
   * @returns Fonction qui génère la cellule pour une ligne donnée
   */
  const createAgeTypeCell = useCallback(
    (sectionKey: keyof typeof tableData) => {
      const AgeTypeCell = (row: PricingTableRow, rowIndex: number) => {
        // Récupère les types d'âge disponibles selon la section et l'état de la ligne
        const availableTypes = getAvailableAgeTypes(
          row.ageTypeId,
          getSectionBaseType(sectionKey, !!row.ageTypeId)
        );

        return (
          <div className="flex items-center gap-2 w-full">
            {/* Sélecteur de type d'âge avec options filtrées */}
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
                  label:
                    ageType.displayLabel ||
                    `${ageType.label} (${ageType.minAge}-${
                      ageType.maxAge
                    } ans)${
                      ageType.outsideParentRoom ? " - Hors chambre parents" : ""
                    }`,
                })),
              ]}
            />

            {/* Bouton pour ajouter une nouvelle position (colonne) - limité à 10 positions max */}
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
      AgeTypeCell.displayName = `AgeTypeCell_${sectionKey}`;
      return AgeTypeCell;
    },
    [
      getAvailableAgeTypes,
      getSectionBaseType,
      updateCell,
      addPosition,
      maxPositions,
    ]
  );

  /**
   * Crée l'en-tête d'une colonne de position avec bouton de suppression
   * Affiche "1er", "2ème", "3ème", etc. avec possibilité de supprimer la dernière colonne
   *
   * @param sectionKey - Clé de la section
   * @param position - Numéro de la position (1, 2, 3, etc.)
   * @returns JSX de l'en-tête avec bouton de suppression si applicable
   */
  const createPositionHeader = useCallback(
    (sectionKey: keyof typeof tableData, position: number) => {
      const sectionMaxPositions = maxPositions[sectionKey] || 1;

      return (
        <div className="flex items-center justify-center gap-2">
          <span>
            {position}
            {position === 1 ? "er" : "ème"}
          </span>
          {/* Bouton de suppression uniquement sur la dernière colonne et s'il y en a plus d'une */}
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

  /**
   * Crée une cellule de saisie de prix pour une position donnée
   * Inclut un champ numérique et un label explicatif selon le type d'âge
   *
   * @param sectionKey - Clé de la section
   * @param position - Numéro de la position
   * @returns Fonction qui génère la cellule pour une ligne donnée
   */
  const createPositionCell = useCallback(
    (sectionKey: keyof typeof tableData, position: number) => {
      const PositionCell = (row: PricingTableRow, rowIndex: number) => {
        // Ne pas afficher de cellule si aucun type d'âge n'est sélectionné
        if (!row.ageTypeId) return null;

        // Récupère le type d'âge pour déterminer le label approprié
        const currentAgeType = ageTypes.find((at) => at.id === row.ageTypeId);
        const baseType = currentAgeType?.baseType as BaseType;

        // Récupérer le prix d'achat si on est en mode SALE et qu'on a les données
        let purchasePrice: number | null = null;
        if (
          pricingType === PricingType.SALE &&
          purchasePricingData &&
          currentDate &&
          row.ageTypeId
        ) {
          purchasePrice = getPriceForAgeType(
            purchasePricingData,
            currentDate,
            roomPricing.roomId,
            row.ageTypeId,
            position
          );
        }

        // Prix de base pour le calcul du supplément (1er adulte double)
        const basePrice = currentAgeType?.isSingleRoom
          ? getFirstDoubleAdultPrice(position)
          : null;

        // Pour l'adulte individuel, afficher les 3 champs mutuellement exclusifs sur une ligne
        if (currentAgeType?.isSingleRoom) {
          return (
            <div className="flex flex-col items-center">
              {/* Afficher le prix d'achat au-dessus du champ si disponible */}
              {purchasePrice !== null && (
                <div className="text-xs text-red-600 font-medium mb-1">
                  Achat: {parseFloat(purchasePrice.toFixed(1))}
                </div>
              )}
              {/* Label explicatif */}
              <div className="text-xs text-gray-500 mb-1">
                {getPositionLabel(position, baseType)}
              </div>
              {/* 3 champs mutuellement exclusifs sur une ligne */}
              <div className="flex items-center gap-1 flex-wrap justify-center">
                {/* Champ prix de base */}
                <div className="flex items-center gap-0.5">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className={`w-16 border-2 text-center text-sm ${
                      (row.positions[position] || 0) > 0
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-300"
                    }`}
                    value={row.positions[position] || ""}
                    onChange={(e) =>
                      updateCell(
                        sectionKey,
                        rowIndex,
                        `position_${position}`,
                        e.target.value
                      )
                    }
                    placeholder="Prix"
                  />
                  <span className="text-xs text-gray-500">€</span>
                </div>

                <span className="text-gray-400 text-xs">ou</span>

                {/* Champ pourcentage */}
                <div className="flex items-center gap-0.5">
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    className={`w-12 border-2 text-center text-sm ${
                      (row.singleRoomSupplements?.[position] || 0) > 0
                        ? "border-orange-500 bg-orange-50"
                        : "border-gray-300"
                    }`}
                    value={row.singleRoomSupplements?.[position] || ""}
                    onChange={(e) =>
                      updateCell(
                        sectionKey,
                        rowIndex,
                        `supplement_${position}`,
                        e.target.value
                      )
                    }
                    placeholder="0"
                  />
                  <span className="text-xs text-gray-500">%</span>
                </div>

                <span className="text-gray-400 text-xs">ou</span>

                {/* Champ valeur fixe */}
                <div className="flex items-center gap-0.5">
                  <span className="text-xs text-gray-500">+</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className={`w-12 border-2 text-center text-sm ${
                      (row.singleRoomFixedSupplements?.[position] || 0) > 0
                        ? "border-green-500 bg-green-50"
                        : "border-gray-300"
                    }`}
                    value={row.singleRoomFixedSupplements?.[position] || ""}
                    onChange={(e) =>
                      updateCell(
                        sectionKey,
                        rowIndex,
                        `fixedSupplement_${position}`,
                        e.target.value
                      )
                    }
                    placeholder="0"
                  />
                  <span className="text-xs text-gray-500">€</span>
                </div>
              </div>
              {/* Afficher le résultat du calcul si % ou fixe est utilisé */}
              {basePrice !== null && (
                <div className="text-xs mt-1">
                  <span className="text-gray-400">Base: {basePrice.toFixed(2)}€</span>
                  {(row.singleRoomSupplements?.[position] || 0) > 0 && (
                    <span className="text-orange-600 font-medium ml-2">
                      = {(basePrice * (1 + row.singleRoomSupplements[position] / 100)).toFixed(2)}€
                    </span>
                  )}
                  {(row.singleRoomFixedSupplements?.[position] || 0) > 0 && (
                    <span className="text-green-600 font-medium ml-2">
                      = {(basePrice + row.singleRoomFixedSupplements[position]).toFixed(2)}€
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        }

        // Pour les autres types d'âge, afficher le champ prix standard
        return (
          <div className="flex flex-col items-center">
            {/* Afficher le prix d'achat au-dessus du champ si disponible */}
            {purchasePrice !== null && (
              <div className="text-xs text-red-600 font-medium mb-1">
                Achat: {parseFloat(purchasePrice.toFixed(1))}
              </div>
            )}
            {/* Champ de saisie du prix avec validation numérique */}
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
            {/* Label explicatif selon le type d'âge et la position */}
            <div className="text-xs text-gray-500 mt-1">
              {getPositionLabel(position, baseType)}
            </div>
          </div>
        );
      };
      PositionCell.displayName = `PositionCell_${sectionKey}_${position}`;
      return PositionCell;
    },
    [
      ageTypes,
      updateCell,
      getPositionLabel,
      purchasePricingData,
      currentDate,
      pricingType,
      roomPricing.roomId,
      getFirstDoubleAdultPrice,
    ]
  );

  /**
   * Crée la colonne principale de sélection du type d'âge
   *
   * @param sectionKey - Clé de la section
   * @returns Configuration de colonne pour le type d'âge
   */
  const createAgeTypeColumn = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow> => {
      return {
        key: "ageType",
        header: "Type de personne",
        cell: createAgeTypeCell(sectionKey),
      };
    },
    [createAgeTypeCell]
  );

  /**
   * Crée toutes les colonnes de position pour une section
   * Le nombre de colonnes dépend du maxPositions de la section
   *
   * @param sectionKey - Clé de la section
   * @returns Tableau des colonnes de position
   */
  const createPositionColumns = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow>[] => {
      const columns: Column<PricingTableRow>[] = [];
      const sectionMaxPositions = maxPositions[sectionKey] || 1;

      // Génère une colonne pour chaque position (1er, 2ème, 3ème, etc.)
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

  /**
   * Génère la configuration complète des colonnes pour une section
   * Combine la colonne type d'âge avec toutes les colonnes de position
   *
   * @param sectionKey - Clé de la section
   * @returns Configuration complète des colonnes
   */
  const generateColumns = useCallback(
    (sectionKey: keyof typeof tableData): Column<PricingTableRow>[] => {
      const columns: Column<PricingTableRow>[] = [];

      // Ajouter la colonne du type d'âge en première position
      columns.push(createAgeTypeColumn(sectionKey));

      // Ajouter toutes les colonnes de position
      columns.push(...createPositionColumns(sectionKey));

      return columns;
    },
    [createAgeTypeColumn, createPositionColumns]
  );

  /**
   * Détermine le style CSS d'une ligne selon le type d'âge sélectionné
   * Utilise les couleurs définies dans les utilitaires pour différencier visuellement les types
   *
   * @param row - Ligne du tableau
   * @returns Styles CSS à appliquer à la ligne
   */
  const getRowStyle = useCallback(
    (row: PricingTableRow): React.CSSProperties => {
      if (!row.ageTypeId) return {};
      const ageType = ageTypes.find((at) => at.id === row.ageTypeId);
      return getAgeTypeRowStyle(ageType);
    },
    [ageTypes]
  );

  /**
   * Génère les actions disponibles pour chaque ligne (duplication, suppression)
   * La duplication n'est disponible que pour les types enfant/adolescent
   *
   * @param sectionKey - Clé de la section
   * @returns Fonction qui génère les actions pour une ligne donnée
   */
  const renderActions = useCallback(
    (sectionKey: keyof typeof tableData) => {
      const actions = (row: PricingTableRow, rowIndex: number) => {
        // Détermine si c'est un type enfant/adolescent pour afficher le bouton de duplication
        const currentAgeType = row.ageTypeId
          ? ageTypes.find((at) => at.id === row.ageTypeId)
          : null;
        const isChildType =
          currentAgeType &&
          (currentAgeType.baseType === CLIENT_TYPE_OPTIONS[1] || // "enfant"
            currentAgeType.baseType === CLIENT_TYPE_OPTIONS[2]); // "adolescent"

        return (
          <div className="flex items-center gap-2">
            {/* Bouton de duplication - uniquement pour les enfants/adolescents */}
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
            {/* Bouton de suppression - toujours disponible */}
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
    <div className="space-y-6 overflow-auto">
      {/* En-tête du composant */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Tarification par type de personne
        </h3>
      </div>

      {activeSections.length === 0 ? (
        // État initial - tableau vide pour commencer la saisie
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
            addButtonText="Ajouter un type de personne"
          />
        </div>
      ) : (
        // Affichage des sections actives - un tableau par catégorie d'âge
        activeSections.map((section) => (
          <div
            key={section.key}
            className="bg-white rounded-lg shadow-sm border border-gray-200"
          >
            {/* En-tête de section avec icône et titre */}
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

            {/* Contenu du tableau avec données et actions */}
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
                  // Couleurs d'en-tête différentes selon la section
                  headerClassName:
                    section.key === "children"
                      ? `bg-${AGE_TYPE_COLORS.enfant} text-white`
                      : section.key === "childrenOutside"
                      ? `bg-${AGE_TYPE_COLORS.adolescent} text-white`
                      : `bg-${AGE_TYPE_COLORS.bébé} text-white`,
                  cellClassName: "border-gray-200 text-center",
                  addButtonClassName: "mt-4 w-full border-dashed",
                }}
              />
              <div className="flex items-center gap-2 mt-4">
                <ParamSettingLink />
                {activeAddSelect === section.key ? (
                  <Select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        // Ajouter une ligne vide puis mettre à jour avec le type sélectionné
                        addRow(section.key);
                        const newRowIndex = section.data.length;
                        updateCell(
                          section.key,
                          newRowIndex,
                          "ageType",
                          e.target.value
                        );
                        setActiveAddSelect(null);
                      }
                    }}
                    options={[
                      { value: "", label: "-- Choisir un type --" },
                      ...getAvailableAgeTypes(
                        null,
                        getSectionBaseType(section.key, false)
                      ).map((ageType) => ({
                        value: ageType.id,
                        label:
                          ageType.displayLabel ||
                          `${ageType.label} (${ageType.minAge}-${ageType.maxAge} ans)`,
                      })),
                    ]}
                  />
                ) : (
                  <Button onClick={() => setActiveAddSelect(section.key)}>
                    Ajouter un type de personne
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default PricingTableDisplay;
