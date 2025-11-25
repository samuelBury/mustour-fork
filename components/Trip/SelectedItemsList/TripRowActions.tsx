import React from "react";
import Link from "next/link";
import { Search, FileText, Edit, Info, Edit3 } from "lucide-react";
import ImageIcon from "@/components/ImageIcon";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import { getEditUrl, getItemType } from "@/components/shared/OrganigrammeTable/utils";

// Helper function to check if an item can have a transfer
const canHaveTransfert = (item: OrganigrammeItem): boolean => {
  const type = getItemType(item);
  return type === "ALLER" || type === "RETOUR";
};

export interface TripRowActionsProps {
  item: OrganigrammeItem;
  isTemporary: boolean;
  onRemove: (section: string, id: string) => void;
  onOpenTransfert?: (item: OrganigrammeItem) => void;
  onOpenCreate: (section: OrganigrammeSection, item: OrganigrammeItem) => void;
  onOpenDocuments: (item: OrganigrammeItem) => void;
  onOpenPeriod: (item: OrganigrammeItem) => void;
  onOpenDetails?: (item: OrganigrammeItem) => void;
  documentCount: number;
}

export const TripRowActions = ({
  item,
  isTemporary,
  onRemove,
  onOpenTransfert,
  onOpenCreate,
  onOpenDocuments,
  onOpenPeriod,
  onOpenDetails,
  documentCount,
}: TripRowActionsProps) => {
  const handleOpenTemporaryEdit = () => {
    if (item.isTemporary && item.temporaryData) {
      onOpenCreate(item.section as OrganigrammeSection, item);
    }
  };

  return (
    <>
      <div className="flex items-center justify-center gap-2">
        {/* Edit icon - different for temporary products */}
        {isTemporary ? (
          <div
            onClick={handleOpenTemporaryEdit}
            className="p-1 rounded hover:bg-gray-100 cursor-pointer"
            title="Finaliser le produit temporaire"
          >
            <Edit3 size={16} className="text-orange-600" />
          </div>
        ) : (
          <Link href={getEditUrl(item)} target="_blank">
            <div className="p-1 rounded hover:bg-gray-100 cursor-pointer">
              <Edit size={16} className="text-blue-600" />
            </div>
          </Link>
        )}

        {/* Delete */}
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

        {/* Search/View - not for temporary */}
        {!isTemporary && (
          <Link target="_blank" href={getEditUrl(item)}>
            <Search size={16} />
          </Link>
        )}

        {/* Transfert linking - only for flights */}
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

        {/* Create new */}
        {!isTemporary && (
          <div
            onClick={() =>
              onOpenCreate(item.section as OrganigrammeSection, item)
            }
            className="p-1 rounded hover:bg-gray-100 cursor-pointer"
          >
            <ImageIcon
              src="/svgs/icons/plus.svg"
              alt="Créer"
              className="w-5 h-5 text-green-500"
            />
          </div>
        )}

        {/* Documents - only for flights and accommodations with pricing period */}
        {!isTemporary &&
          (item.flightId || (item.hostingId && item.pricingPeriodId)) && (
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

      {/* Second row of actions */}
      <div className="flex items-center justify-center gap-2">
        {/* Details */}
        {onOpenDetails && !isTemporary && (
          <Info
            onClick={() => onOpenDetails(item)}
            size={16}
            className="text-blue-600 cursor-pointer"
          />
        )}
      </div>
    </>
  );
};

/**
 * Period cell content for accommodations
 */
export const PeriodCell = ({
  item,
  onOpenPeriod,
}: {
  item: OrganigrammeItem;
  onOpenPeriod: (item: OrganigrammeItem) => void;
}) => {
  if (item.section !== "hebergement") return null;

  const getPeriodDisplay = (): string => {
    if (!item.pricingPeriodId) return "Aucune";
    const partialCount =
      item.partialPricings?.filter((p) => p.isPartial).length || 0;
    return partialCount > 0 ? `${partialCount} partielle(s)` : "Complète";
  };

  return (
    <div
      onClick={() => onOpenPeriod(item)}
      className="cursor-pointer hover:text-blue-600"
    >
      {getPeriodDisplay()}
    </div>
  );
};
