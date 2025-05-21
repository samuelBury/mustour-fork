import {
  PlaneTakeoff,
  Bus,
  Hotel,
  X,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  BusFront,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeItem } from "@/types/trip";
import Button from "@/components/Button";
import { useState } from "react";
import OrganigrammeModal from "./OrganigrammeModal";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import React from "react";
import Image from "next/image";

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

  const [modalOpen, setModalOpen] = useState(false);
  const [linkedItem, setLinkedItem] = useState<{
    id: string;
    section: string;
    type: string;
    direction?: { aller: boolean; retour: boolean };
  } | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

  const handleOpenTransfertModal = (item: OrganigrammeItem) => {
    // Déterminer la direction en fonction du type d'élément source
    const itemType = getItemType(item);
    let transfertDirection = { aller: false, retour: false };

    if (itemType === "ALLER") {
      transfertDirection = { aller: true, retour: false };
    } else if (itemType === "RETOUR") {
      transfertDirection = { aller: false, retour: true };
    }

    setLinkedItem({
      id: item.id,
      section: item.section,
      type: item.section === "hebergement" ? "TRANSFERT" : itemType,
      direction: transfertDirection,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setLinkedItem(null);
  };

  // Fonction pour ouvrir la page de création dans un nouvel onglet
  const openCreatePage = (section: string) => {
    const url = createUrlConfig[section as keyof typeof createUrlConfig];
    if (url) {
      window.open(url, "_blank");
    }
  };

  if (!hasItems) {
    return null;
  }

  const getRowColor = (type: string): string => {
    switch (type) {
      case "ALLER":
      case "TRANSFERT ALLER":
        return "bg-[#EF6D00] text-white";
      case "HEBERGEMENT":
        return "text-black-500";
      case "TRANSFERT RETOUR":
        return "bg-blue-500 text-white";
      case "RETOUR":
        return "bg-blue-500 text-white";
      default:
        return "";
    }
  };

  const getCategoryImage = (section: string, item: OrganigrammeItem) => {
    const isRetour =
      section === "transport" ? !item.direction?.aller : item.direction?.retour;

    switch (section) {
      case "transport":
        return (
          <div className="flex justify-center items-center">
            <Image
              src="/svgs/plane.svg"
              alt="Transport"
              width={80}
              height={80}
              className={`mx-auto ${isRetour ? "transform scale-x-[-1]" : ""}`}
            />
          </div>
        );
      case "transfert":
        return (
          <div className="flex justify-center items-center">
            <Image
              src="/svgs/bus-outbound.svg"
              alt="Transfert"
              width={80}
              height={80}
              className={`mx-auto ${isRetour ? "transform scale-x-[-1]" : ""}`}
            />
          </div>
        );
      case "hebergement":
        return (
          <div className="flex justify-center items-center">
            <Image
              src="/svgs/hotel.svg"
              alt="Hébergement"
              width={50}
              height={50}
              className="mx-auto bg-[#166678] rounded-md p-1"
            />
          </div>
        );
      default:
        return null;
    }
  };

  const getItemType = (item: OrganigrammeItem) => {
    if (item.section === "transport") {
      return item.direction?.aller ? "ALLER" : "RETOUR";
    } else if (item.section === "transfert") {
      return item.direction?.aller
        ? "TRANSFERT ALLER"
        : item.direction?.retour
        ? "TRANSFERT RETOUR"
        : "TRANSFERT";
    } else if (item.section === "hebergement") {
      return "HEBERGEMENT";
    }
    return "";
  };

  // Déterminer si un élément peut avoir un transfert lié
  const canHaveTransfert = (item: OrganigrammeItem) => {
    const type = getItemType(item);
    return type === "ALLER" || type === "RETOUR" || type === "HEBERGEMENT";
  };

  const sortedItems = [...items].sort((a, b) => {
    const typeA = getItemType(a);
    const typeB = getItemType(b);

    // Définir l'ordre de priorité pour chaque type
    const orderPriority: Record<string, number> = {
      ALLER: 1,
      "TRANSFERT ALLER": 2,
      HEBERGEMENT: 3,
      "TRANSFERT RETOUR": 4,
      RETOUR: 5,
    };

    // Obtenir la priorité pour chaque élément
    const priorityA = orderPriority[typeA] || 999;
    const priorityB = orderPriority[typeB] || 999;

    // Trier par priorité
    return priorityA - priorityB;
  });

  // Regrouper les éléments par type
  const groupedItems: Record<string, OrganigrammeItem[]> = {};
  sortedItems.forEach((item) => {
    const type = getItemType(item);
    if (!groupedItems[type]) {
      groupedItems[type] = [];
    }
    groupedItems[type].push(item);
  });

  // Fonction pour gérer l'expansion/réduction d'un groupe
  const toggleGroupExpansion = (groupType: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupType]: !prev[groupType],
    }));
  };

  // Fonction pour déplacer un groupe entier
  const moveGroup = (groupType: string, direction: "up" | "down") => {
    // Identifier tous les groupes et leur position
    const groupTypes = Object.keys(groupedItems);
    const currentGroupIndex = groupTypes.indexOf(groupType);

    if (direction === "up" && currentGroupIndex > 0) {
      // Prendre le premier élément du groupe actuel et le premier du groupe précédent
      const currentGroupFirstItem = groupedItems[groupType][0];

      // Utiliser les IDs pour déplacer le groupe
      onMoveItem(
        `${currentGroupFirstItem.section}-${currentGroupFirstItem.id}`,
        "up"
      );
    } else if (
      direction === "down" &&
      currentGroupIndex < groupTypes.length - 1
    ) {
      // Prendre le dernier élément du groupe actuel et le premier du groupe suivant
      const currentGroupLastItem =
        groupedItems[groupType][groupedItems[groupType].length - 1];

      // Utiliser les IDs pour déplacer le groupe
      onMoveItem(
        `${currentGroupLastItem.section}-${currentGroupLastItem.id}`,
        "down"
      );
    }
  };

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
                      console.log("item", item);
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
                            {getCategoryImage(item.section, item)}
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
                              <Button
                                variant="transparent"
                                onClick={() =>
                                  onRemoveItem(item.section, item.id)
                                }
                                className="p-1 rounded hover:bg-gray-100"
                                aria-label="Supprimer"
                              >
                                <X className="w-5 h-5 text-red-500" />
                              </Button>

                              {canHaveTransfert(item) && (
                                <Button
                                  variant="transparent"
                                  onClick={() => handleOpenTransfertModal(item)}
                                  className="p-1 rounded hover:bg-gray-100"
                                  aria-label="Ajouter un transfert"
                                >
                                  <BusFront className="w-5 h-5 text-blue-500" />
                                </Button>
                              )}

                              <Button
                                variant="transparent"
                                onClick={() => openCreatePage(item.section)}
                                className="p-1 rounded hover:bg-gray-100"
                                aria-label="Créer un élément similaire"
                              >
                                <ExternalLink className="w-5 h-5 text-green-500" />
                              </Button>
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
