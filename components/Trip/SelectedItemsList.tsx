import { ChevronUp, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeItem } from "@/types/trip";
import Button from "@/components/Button";
import OrganigrammeModal from "./OrganigrammeModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import React from "react";

import {
  canHaveTransfert,
  getItemType,
  getRowColor,
  useSelectedItems,
} from "@/hooks/useSelectedItems";
import CategoryImage from "./CategoryImage";
import ImageIcon from "@/components/ImageIcon";

// Configuration des URLs de création pour chaque type
const createUrlConfig = {
  transport: "/dashboard/flight/add",
  transfert: "/dashboard/autocar/add",
  hebergement: "/dashboard/hebergement/create",
  restaurations: "/dashboard/restauration/create",
  activites: "/dashboard/activite/create",
  other: "/dashboard/other/create",
};

interface SelectedItemsListProps {
  items: OrganigrammeItem[];
  onRemoveItem: (section: string, id: string) => void;
  onMoveItem: (globalId: string, direction: "up" | "down") => void;
}

export default function SelectedItemsList({
  items,
  onRemoveItem,
  onMoveItem,
}: SelectedItemsListProps) {
  const hasItems = items.length > 0;
  const { selectedItems, addItem, removeItem } = useOrganigramme();

  const {
    modalState: { isOpen: modalOpen, linkedItem, close: closeModal },
    expandedGroups,
    groupedItems,
    actions: { toggleGroupExpansion, moveGroup, openTransfertModal },
  } = useSelectedItems(items, onRemoveItem, onMoveItem);

  // // Fonction pour ouvrir la page de création dans un nouvel onglet
  const openCreatePage = (section: string) => {
    const url = createUrlConfig[section as keyof typeof createUrlConfig];
    if (url) {
      window.open(url, "_blank");
    }
  };

  if (!hasItems) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow mt-6">
      {linkedItem && (
        <OrganigrammeModal
          isOpen={modalOpen}
          onClose={closeModal}
          currentSection="transfert"
          selectedItems={selectedItems}
          addItem={addItem}
          removeItem={removeItem}
          linkedItemId={linkedItem.id}
          linkedItemType={linkedItem.type}
          linkedItemSection={linkedItem.section}
        />
      )}

      <BlockTitle
        title="Éléments sélectionnés"
        color="#1B4965"
        classNames={{
          title: "text-white",
          content: "overflow-x-auto",
        }}
        defaultFolded={false}
      >
        <table className="min-w-full border-collapse">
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
              <th className="p-2 border">Nbre de places Total</th>
              <th className="p-2 border"></th>
            </tr>
          </thead>
          <tbody className="text-center">
            {Object.entries(groupedItems).map(
              ([groupType, groupItems], groupTypeIndex) => {
                const isExpanded = expandedGroups[groupType] || false;
                const displayItems = isExpanded ? groupItems : [groupItems[0]];
                const hasMultipleItems = groupItems.length > 1;
                const isFirstGroup = groupTypeIndex === 0;
                const isLastGroup =
                  groupTypeIndex === Object.keys(groupedItems).length - 1;
                const rowBgColor =
                  groupTypeIndex % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

                return (
                  <React.Fragment key={`group-${groupType}`}>
                    {displayItems.map((item, groupIndex) => {
                      const type = getItemType(item);
                      const globalId = `${item.section}-${item.id}`;
                      const isFirstItemInGroup = groupIndex === 0;

                      return (
                        <tr key={globalId} className={`${rowBgColor}`}>
                          <td className="p-2 border">
                            <div className="flex flex-col">
                              {isFirstItemInGroup && (
                                <>
                                  <Button
                                    variant="transparent"
                                    onClick={() => moveGroup(groupType, "up")}
                                    disabled={isFirstGroup}
                                    className={`p-1 ${
                                      isFirstGroup
                                        ? "opacity-30 cursor-not-allowed"
                                        : "hover:bg-gray-200"
                                    }`}
                                  >
                                    <ChevronUp size={16} />
                                  </Button>
                                  <Button
                                    variant="transparent"
                                    onClick={() => moveGroup(groupType, "down")}
                                    disabled={isLastGroup}
                                    className={`p-1 ${
                                      isLastGroup
                                        ? "opacity-30 cursor-not-allowed"
                                        : "hover:bg-gray-200"
                                    }`}
                                  >
                                    <ChevronDown size={16} />
                                  </Button>
                                </>
                              )}
                            </div>
                          </td>
                          <td
                            className={`p-2 border font-bold ${getRowColor(
                              type
                            )}`}
                          >
                            {hasMultipleItems && (
                              <Button
                                variant="transparent"
                                onClick={() => toggleGroupExpansion(groupType)}
                                className="p-1 hover:bg-gray-200 mb-1"
                              >
                                {isExpanded ? (
                                  <ChevronUp size={16} />
                                ) : (
                                  <ChevronDown size={16} />
                                )}
                              </Button>
                            )}
                            {type}{" "}
                            {hasMultipleItems &&
                              groupIndex === 0 &&
                              !isExpanded && (
                                <span className="ml-1">
                                  ({groupItems.length})
                                </span>
                              )}
                          </td>
                          <td className="p-2 border">
                            {item.departureDate
                              ? format(
                                  new Date(item.departureDate as Date),
                                  "dd/MM",
                                  {
                                    locale: fr,
                                  }
                                )
                              : item.checkInDate
                              ? format(
                                  new Date(item.checkInDate as Date),
                                  "dd/MM",
                                  {
                                    locale: fr,
                                  }
                                )
                              : ""}
                          </td>
                          <td className="p-2 border text-center">
                            <CategoryImage section={item.section} item={item} />
                          </td>
                          <td className="p-2 border">
                            {item.departureCity
                              ? (item.departureCity as string)
                              : item.title
                              ? (item.title as string)
                              : item.city
                              ? (item.city as string)
                              : ""}
                          </td>
                          <td className="p-2 border">
                            {(item.departureAirport as string) || ""}
                          </td>
                          <td className="p-2 border text-center">➡️</td>
                          <td className="p-2 border">
                            {(item.arrivalCity as string) ||
                              (item.city as string) ||
                              ""}
                          </td>
                          <td className="p-2 border">
                            {(item.arrivalAirport as string) || ""}
                          </td>
                          <td className="p-2 border">
                            {item.section === "transport" && (
                              <div className="flex justify-center">
                                <BaggageSection
                                  handLuggageCount={
                                    item.handLuggageCount as number
                                  }
                                  holdLuggageCount={
                                    item.holdLuggageCount as number
                                  }
                                  classNames={{
                                    handLuggageIcon: "text-black-500",
                                    holdLuggageIcon: "text-black-500",
                                    handLuggageText: "text-black-500",
                                    holdLuggageText: "text-black-500",
                                  }}
                                />
                              </div>
                            )}
                            {item.section !== "transport" &&
                              (item.baggage ? `${item.baggage} kg` : "")}
                          </td>
                          <td className="p-2 border">
                            {(item.pax as number) || ""}
                          </td>
                          <td className="p-2 border">
                            <div className="flex items-center justify-center gap-2">
                              <div
                                onClick={() =>
                                  onRemoveItem(item.section, item.id)
                                }
                                className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                                aria-label="Supprimer"
                              >
                                <ImageIcon
                                  src="/svgs/icons/delete.svg"
                                  alt="Supprimer"
                                  className="w-5 h-5 text-red-500"
                                />
                              </div>

                              {canHaveTransfert(item) && (
                                <div
                                  onClick={() => openTransfertModal(item)}
                                  className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                                  aria-label="Ajouter un transfert"
                                >
                                  <ImageIcon
                                    src="/svgs/icons/edit.svg"
                                    alt="Ajouter un transfert"
                                    className="w-5 h-5 text-blue-500"
                                  />
                                </div>
                              )}

                              <div
                                onClick={() => openCreatePage(item.section)}
                                className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                                aria-label="Créer un élément similaire"
                              >
                                <ImageIcon
                                  src="/svgs/icons/plus.svg"
                                  alt="Créer un élément similaire"
                                  className="w-5 h-5 text-green-500"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              }
            )}
          </tbody>
        </table>
      </BlockTitle>
    </div>
  );
}
