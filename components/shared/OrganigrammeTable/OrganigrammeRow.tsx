import { ChevronUp, ChevronDown } from "lucide-react";
import Button from "@/components/Button";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import CategoryImage from "@/components/Trip/CategoryImage";
import { OrganigrammeRowProps } from "./types";
import { formatOrganigrammeDate, getCityDisplay, getItemType, getRowColor } from "./utils";
import ImageIcon from "@/components/ImageIcon";

export const OrganigrammeRow = ({
  item,
  index,
  isFirst,
  isLast,
  isExpanded,
  isFirstOfGroup,
  groupLength,
  groupBg,
  groupHasTemporary = false,
  onMove,
  onRemove,
  onToggleExpansion,
  renderActions,
  renderPeriodCell,
  showLinkedTransfers = false,
  onToggleLinkedTransfers,
  isSelected,
  onRowClick,
}: OrganigrammeRowProps) => {
  const type = getItemType(item);
  const isTemporary = item.isTemporary;
  const rowOpacity = isTemporary ? "opacity-50" : "";

  // Variables intermediaires pour rendre la logique plus lisible
  const isMultiItemGroup = groupLength > 1 && isFirstOfGroup;
  const isTransferWithoutTemporary = item.section === "transfert" && !groupHasTemporary;

  // Afficher le bouton d'expansion: groupes multi-items sauf les transferts sans temporaire
  const showExpansionToggle = isMultiItemGroup && !isTransferWithoutTemporary;

  // Afficher le compteur: groupes multi-items quand ils sont collapses
  const isCollapsedGroup = !isExpanded || isTransferWithoutTemporary;
  const showGroupCount = isMultiItemGroup && isCollapsedGroup;

  const handleRowClick = (e: React.MouseEvent) => {
    // Éviter de déclencher si clic sur un bouton/lien interne
    if ((e.target as HTMLElement).closest('button, a')) return;
    onRowClick?.();
  };

  const selectedStyles = isSelected ? "bg-blue-50 ring-1 ring-blue-300" : "";
  const clickableStyles = onRowClick ? "cursor-pointer hover:bg-gray-50" : "";

  return (
    <tr
      className={`${groupBg} ${rowOpacity} ${selectedStyles} ${clickableStyles}`}
      onClick={onRowClick ? handleRowClick : undefined}
    >
      {/* Colonne Ordre */}
      <td className="p-2 border">
        <div className="flex flex-col">
          <Button
            variant="transparent"
            onClick={() => onMove(index, "up")}
            disabled={isFirst}
            className={`p-1 ${
              isFirst ? "opacity-30 cursor-not-allowed" : "hover:bg-gray-200"
            }`}
          >
            <ChevronUp size={16} />
          </Button>
          <Button
            variant="transparent"
            onClick={() => onMove(index, "down")}
            disabled={isLast}
            className={`p-1 ${
              isLast ? "opacity-30 cursor-not-allowed" : "hover:bg-gray-200"
            }`}
          >
            <ChevronDown size={16} />
          </Button>
        </div>
      </td>

      {/* Colonne Type */}
      <td className={`p-2 border font-bold w-24 ${getRowColor(type)}`}>
        {showExpansionToggle && (
          <Button
            variant="transparent"
            onClick={() => onToggleExpansion(type)}
            className="p-1 hover:bg-gray-200 mb-1"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>
        )}
        {type}
        {showGroupCount && <span className="ml-1">({groupLength})</span>}
      </td>

      {/* Colonne Date */}
      <td className="p-2 border w-32">
        {formatOrganigrammeDate(item.departureDate as string, item.checkInDate as string)}
      </td>

      {/* Colonne Catégories */}
      <td className="p-2 border text-center">
        <CategoryImage section={item.section} item={item} />
      </td>

      {/* Colonne Départ */}
      <td className="p-2 border">{getCityDisplay(item, "departure")}</td>

      {/* Colonne Aéroport Départ */}
      <td className="p-2 border">{(item.departureLocation as string) || ""}</td>

      {/* Colonne Flèche */}
      <td className="p-2 border text-center">➡️</td>

      {/* Colonne Arrivée */}
      <td className="p-2 border">{getCityDisplay(item, "arrival")}</td>

      {/* Colonne Aéroport Arrivée */}
      <td className="p-2 border">{(item.arrivalLocation as string) || ""}</td>

      {/* Colonne Bagages */}
      <td className="p-2 border">
        {item.section === "transport" ? (
          <div className="flex justify-center">
            <BaggageSection
              handLuggageCount={(item.handLuggageCount as number) || 0}
              holdLuggageCount={(item.holdLuggageCount as number) || 0}
              classNames={{
                handLuggageIcon: "text-black-500",
                holdLuggageIcon: "text-black-500",
                handLuggageText: "text-black-500",
                holdLuggageText: "text-black-500",
              }}
            />
          </div>
        ) : item.baggage ? (
          `${item.baggage} kg`
        ) : (
          ""
        )}
      </td>

      {/* Colonne Periode */}
      <td className="p-2 border">
        {renderPeriodCell ? renderPeriodCell(item) : null}
      </td>

      {/* Colonne Nombre de places */}
      <td className="p-2 border">{(item.pax as number) || 0}</td>

      {/* Colonne Actions - Custom slot */}
      <td className="p-2 border">
        {renderActions ? (
          renderActions({ item, isTemporary: !!isTemporary, onRemove })
        ) : (
          <DefaultActions item={item} onRemove={onRemove} />
        )}
        {/* Linked transfers toggle */}
        {item.section === "transport" &&
          item.linkedTransfersCount &&
          item.linkedTransfersCount > 0 &&
          !isTemporary &&
          onToggleLinkedTransfers && (
            <div className="flex items-center justify-center mt-1">
              <div
                onClick={() =>
                  onToggleLinkedTransfers(`${item.section}-${item.id}`)
                }
                className="p-1 rounded hover:bg-gray-100 cursor-pointer flex items-center"
                title={
                  showLinkedTransfers
                    ? "Masquer les transferts liés"
                    : "Voir les transferts liés"
                }
              >
                {showLinkedTransfers ? (
                  <ChevronUp size={16} className="text-orange-500" />
                ) : (
                  <ChevronDown size={16} className="text-orange-500" />
                )}
                <span className="text-xs text-orange-500 ml-1">
                  ({item.linkedTransfersCount})
                </span>
              </div>
            </div>
          )}
      </td>
    </tr>
  );
};

/**
 * Default actions when no custom renderActions is provided
 */
const DefaultActions = ({
  item,
  onRemove,
}: {
  item: { section?: string; id?: string };
  onRemove: (section: string, id: string) => void;
}) => (
  <div className="flex items-center justify-center gap-2">
    <div
      onClick={() => onRemove(item.section || "", item.id || "")}
      className="p-1 rounded hover:bg-gray-100 cursor-pointer"
    >
      <ImageIcon
        src="/svgs/icons/delete.svg"
        alt="Supprimer"
        className="w-5 h-5 text-red-500"
      />
    </div>
  </div>
);
