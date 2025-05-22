import { useState, useMemo } from "react";
import { OrganigrammeItem } from "@/types/trip";
import { useOrganigramme } from "@/contexts/OrganigrammeContext";

export interface LinkedItem {
  id: string;
  section: string;
  type: string;
  direction?: { aller: boolean; retour: boolean };
}

export function useSelectedItems(
  items: OrganigrammeItem[],
  onRemoveItem: (section: string, id: string) => void,
  onMoveItem: (globalId: string, direction: "up" | "down") => void
) {
  const { selectedItems, addItem, removeItem } = useOrganigramme();
  const [modalOpen, setModalOpen] = useState(false);
  const [linkedItem, setLinkedItem] = useState<LinkedItem | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

  // Grouper et trier les éléments
  const groupedItems = useMemo(() => {
    const sortedItems = [...items].sort((a, b) => {
      const typeA = getItemType(a);
      const typeB = getItemType(b);

      const orderPriority = {
        ALLER: 1,
        "TRANSFERT ALLER": 2,
        HEBERGEMENT: 3,
        "TRANSFERT RETOUR": 4,
        RETOUR: 5,
      };

      return (orderPriority[typeA] || 999) - (orderPriority[typeB] || 999);
    });

    const grouped: Record<string, OrganigrammeItem[]> = {};
    sortedItems.forEach((item) => {
      const type = getItemType(item);
      if (!grouped[type]) {
        grouped[type] = [];
      }
      grouped[type].push(item);
    });

    return grouped;
  }, [items]);

  const handleOpenTransfertModal = (item: OrganigrammeItem) => {
    const itemType = getItemType(item);
    const transfertDirection = {
      aller: itemType === "ALLER",
      retour: itemType === "RETOUR",
    };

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

  const toggleGroupExpansion = (groupType: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupType]: !prev[groupType],
    }));
  };

  const moveGroup = (groupType: string, direction: "up" | "down") => {
    const groupTypes = Object.keys(groupedItems);
    const currentGroupIndex = groupTypes.indexOf(groupType);

    if (direction === "up" && currentGroupIndex > 0) {
      const currentGroupFirstItem = groupedItems[groupType][0];
      onMoveItem(
        `${currentGroupFirstItem.section}-${currentGroupFirstItem.id}`,
        "up"
      );
    } else if (
      direction === "down" &&
      currentGroupIndex < groupTypes.length - 1
    ) {
      const currentGroupLastItem =
        groupedItems[groupType][groupedItems[groupType].length - 1];
      onMoveItem(
        `${currentGroupLastItem.section}-${currentGroupLastItem.id}`,
        "down"
      );
    }
  };

  return {
    hasItems: items.length > 0,
    groupedItems,
    expandedGroups,
    modalState: {
      isOpen: modalOpen,
      linkedItem,
      selectedItems,
      addItem,
      removeItem,
      close: closeModal,
    },
    actions: {
      openTransfertModal: handleOpenTransfertModal,
      toggleGroupExpansion,
      moveGroup,
      removeItem: onRemoveItem,
    },
  };
}

// Utilitaires
export function getItemType(item: OrganigrammeItem): string {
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
}

export function canHaveTransfert(item: OrganigrammeItem): boolean {
  const type = getItemType(item);
  return type === "ALLER" || type === "RETOUR" || type === "HEBERGEMENT";
}

export function getRowColor(type: string): string {
  switch (type) {
    case "ALLER":
    case "TRANSFERT ALLER":
      return "bg-[#EF6D00] text-white";
    case "HEBERGEMENT":
      return "text-black-500";
    case "TRANSFERT RETOUR":
    case "RETOUR":
      return "bg-blue-500 text-white";
    default:
      return "";
  }
}
