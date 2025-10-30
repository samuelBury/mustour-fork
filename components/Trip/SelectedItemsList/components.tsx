import React from "react";
import {
  ChevronUp,
  ChevronDown,
  Search,
  FileText,
  Edit,
  Info,
  Edit3,
} from "lucide-react";
import Link from "next/link";
import Button from "@/components/Button";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import ImageIcon from "@/components/ImageIcon";
import CategoryImage from "../CategoryImage";
import {
  canHaveTransfert,
  getItemType,
  getRowColor,
} from "@/hooks/organigram/useSelectedItems";
import { TableRowProps } from "./types";
import {
  formatDate,
  getCityDisplay,
  getPeriodDisplay,
  getEditUrl,
} from "./utils";

export const TableHeader = () => (
  <thead className="bg-primary text-white">
    <tr>
      <th className="p-2 border">Ordre</th>
      <th className="p-2 border">Type</th>
      <th className="p-2 border">Date</th>
      <th className="p-2 border">Catégories</th>
      <th className="p-2 border">Départ</th>
      <th className="p-2 border">Aéroport</th>
      <th className="p-2 border"></th>
      <th className="p-2 border">Arrivée</th>
      <th className="p-2 border">Aéroport</th>
      <th className="p-2 border">Bagages</th>
      <th className="p-2 border">Periode</th>
      <th className="p-2 border">Nbre de places</th>
      <th className="p-2 border"></th>
    </tr>
  </thead>
);

export const TableRow = ({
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
  onToggleLinkedTransfers,
  onOpenTransfert,
  onOpenCreate,
  onOpenDocuments,
  onOpenPeriod,
  onOpenEdit,
  onOpenDetails,
  documentCount,
  showLinkedTransfers = false,
}: TableRowProps) => {
  const type = getItemType(item);
  const isTemporary = item.isTemporary;
  // Apply reduced opacity for temporary products
  const rowOpacity = isTemporary ? "opacity-50" : "";

  // This should open the search modal with prefilled data
  const handleOpenTemporaryEdit = () => {
    if (item.isTemporary && item.temporaryData && onOpenCreate) {
      // Call onOpenCreate which should open the OrganigrammeModal
      // Pass the item to indicate it's a temporary edit
      onOpenCreate(item.section, item);
    }
  };

  return (
    <tr className={`${groupBg} ${rowOpacity}`}>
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
      <td className={`p-2 border font-bold ${getRowColor(type)}`}>
        {/* Afficher le chevron pour les non-transferts OU pour les transferts avec items temporaires dans le groupe */}
        {groupLength > 1 &&
          isFirstOfGroup &&
          (item.section !== "transfert" || groupHasTemporary) && (
            <Button
              variant="transparent"
              onClick={() => onToggleExpansion(type)}
              className="p-1 hover:bg-gray-200 mb-1"
            >
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </Button>
          )}
        {type}
        {/* Pour les transferts sans items temporaires dans le groupe, afficher le nombre directement */}
        {item.section === "transfert" &&
          groupLength > 1 &&
          isFirstOfGroup &&
          !groupHasTemporary && <span className="ml-1">({groupLength})</span>}
        {/* Pour les transferts avec items temporaires dans le groupe ou autres types, afficher le nombre si non-expandé */}
        {(item.section !== "transfert" || groupHasTemporary) &&
          !isExpanded &&
          groupLength > 1 &&
          isFirstOfGroup && <span className="ml-1">({groupLength})</span>}
      </td>
      <td className="p-2 border">
        {formatDate(item.departureDate as string, item.checkInDate as string)}
      </td>
      <td className="p-2 border text-center">
        <CategoryImage section={item.section} item={item} />
      </td>
      <td className="p-2 border">{getCityDisplay(item, "departure")}</td>
      <td className="p-2 border">{(item.departureLocation as string) || ""}</td>
      <td className="p-2 border text-center">➡️</td>
      <td className="p-2 border">{getCityDisplay(item, "arrival")}</td>
      <td className="p-2 border">{(item.arrivalLocation as string) || ""}</td>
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
      <td className="p-2 border">
        {item.section === "hebergement" && (
          <div
            onClick={() => onOpenPeriod(item)}
            className="cursor-pointer hover:text-blue-600"
          >
            {getPeriodDisplay(item)}
          </div>
        )}
      </td>
      <td className="p-2 border">{(item.pax as number) || 0}</td>
      <td className="p-2 border">
        <div className="flex items-center justify-center gap-2">
          {/* Show special edit icon for temporary products */}
          {isTemporary ? (
            <div
              onClick={handleOpenTemporaryEdit}
              className="p-1 rounded hover:bg-gray-100 cursor-pointer"
              title="Finaliser le produit temporaire"
            >
              <Edit3 size={16} className="text-orange-600" />
            </div>
          ) : (
            onOpenEdit && (
              <div
                onClick={onOpenEdit}
                className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                title="Modifier"
              >
                <Edit size={16} className="text-blue-600" />
              </div>
            )
          )}
          <div
            onClick={() => onRemove(item.section, item.id)}
            className="p-1 rounded hover:bg-gray-100 cursor-pointer"
          >
            <ImageIcon
              src="/svgs/icons/delete.svg"
              alt="Supprimer"
              className="w-5 h-5 text-red-500"
            />
          </div>
          {!isTemporary && (
            <Link target="_blank" href={getEditUrl(item)}>
              <Search size={16} />
            </Link>
          )}
          {canHaveTransfert(item) && onOpenTransfert && !isTemporary && (
            <div
              onClick={() => onOpenTransfert(item)}
              className="p-1 rounded hover:bg-gray-100 cursor-pointer"
            >
              <ImageIcon
                src="/svgs/bus-outbound.svg"
                alt="Bus"
                className="w-6 h-6 text-blue-600"
              />
            </div>
          )}
          {!isTemporary && (
            <div
              onClick={() => onOpenCreate(item.section, item)}
              className="p-1 rounded hover:bg-gray-100 cursor-pointer"
            >
              <ImageIcon
                src="/svgs/icons/plus.svg"
                alt="Créer"
                className="w-5 h-5 text-green-500"
              />
            </div>
          )}
          {!isTemporary &&
            (item.flightId ||
              item.autocarId ||
              (item.hostingId && item.pricingPeriodId)) && (
              <div
                onClick={() => onOpenDocuments(item)}
                className="p-1 rounded hover:bg-gray-100 cursor-pointer relative"
              >
                <FileText
                  size={16}
                  className="text-gray-600 hover:text-blue-600"
                />
                {documentCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {documentCount}
                  </span>
                )}
              </div>
            )}
        </div>
        <div className="flex items-center justify-center gap-2">
          {onOpenDetails && !isTemporary && (
            <Info
              onClick={() => onOpenDetails(item)}
              size={16}
              className="text-blue-600 cursor-pointer"
            />
          )}
          {/* Bouton pour afficher les transferts liés */}
          {item.section === "transport" &&
          item.linkedTransfersCount &&
          item.linkedTransfersCount > 0 &&
          !isTemporary &&
          onToggleLinkedTransfers ? (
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
          ) : null}
        </div>
      </td>
    </tr>
  );
};
