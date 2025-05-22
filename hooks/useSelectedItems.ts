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
  onReorderItems: (newItems: OrganigrammeItem[]) => void
) {
  const { selectedItems, addItem, removeItem } = useOrganigramme();
  const [modalOpen, setModalOpen] = useState(false);
  const [linkedItem, setLinkedItem] = useState<LinkedItem | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

  // Grouper et trier les éléments
  const groupedItems = useMemo(() => {
    const grouped: Record<string, OrganigrammeItem[]> = {};
    items.forEach((item) => {
      const type = getItemType(item);
      if (!grouped[type]) grouped[type] = [];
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
    // 1) Les types de groupes dans l’ordre actuel
    const groupTypes = Object.keys(groupedItems);
    const idx = groupTypes.indexOf(groupType);
    if (
      (direction === "up" && idx === 0) ||
      (direction === "down" && idx === groupTypes.length - 1)
    ) {
      return;
    }

    // 2) Swap
    const swapped = [...groupTypes];
    const target = direction === "up" ? idx - 1 : idx + 1;
    [swapped[idx], swapped[target]] = [swapped[target], swapped[idx]];

    // 3) Aplatissement et 4) réassignation d’ordre
    const newItems = swapped.flatMap((type) => groupedItems[type]);
    const orderedItems = newItems.map((item, i) => ({
      ...item,
      order: i, // <-- nouvelle propriété
    }));

    // 5) On “remonte” le tableau complet
    onReorderItems(orderedItems);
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
