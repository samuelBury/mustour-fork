import { useState, useMemo, useCallback } from "react";
import { useOrganigrammeWithTemporary } from "@/hooks/organigram/useOrganigrammeWithTemporary";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import { TripDataFromServer } from "@/lib/trip/helpers";

interface UseReservationOrganigrammeReturn {
  items: OrganigrammeItem[];
  activeFilter: OrganigrammeSection | null;
  handleFilterChange: (filter: OrganigrammeSection | null) => void;
  expandedGroups: Record<string, boolean>;
  toggleGroupExpansion: (groupType: string) => void;
  closeAllGroups: () => void;
  reorderTransfersForFlight: (
    flightId: string,
    direction: "aller" | "retour"
  ) => void;
}

export const useReservationOrganigramme = (
  tripData: TripDataFromServer | null | undefined
): UseReservationOrganigrammeReturn => {
  const [activeFilter, setActiveFilter] = useState<OrganigrammeSection | null>(
    null
  );
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [manualReorderedItems, setManualReorderedItems] = useState<
    OrganigrammeItem[] | null
  >(null);

  const { getAllItemsFlat } = useOrganigrammeWithTemporary(tripData);

  // Sort items: filtered type first, then others
  // IMPORTANT: Assign new order values so OrganigrammeTable respects our sorting
  const items = useMemo(() => {
    // Si un réordonnancement manuel est défini, l'utiliser
    if (manualReorderedItems) return manualReorderedItems;

    const allItems = getAllItemsFlat();
    if (!activeFilter) return allItems;

    const filtered = allItems.filter((item) => item.section === activeFilter);
    const others = allItems.filter((item) => item.section !== activeFilter);

    // Assign new order values to respect filter sorting
    return [...filtered, ...others].map((item, index) => ({
      ...item,
      order: index,
    }));
  }, [getAllItemsFlat, activeFilter, manualReorderedItems]);

  const handleFilterChange = useCallback(
    (filter: OrganigrammeSection | null) => {
      setActiveFilter(filter);
    },
    []
  );

  const toggleGroupExpansion = useCallback((groupType: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupType]: !prev[groupType],
    }));
  }, []);

  const closeAllGroups = useCallback(() => {
    setExpandedGroups({});
  }, []);

  // Réordonner les items pour placer les transferts liés juste après les vols de même direction
  const reorderTransfersForFlight = useCallback(
    (flightId: string, direction: "aller" | "retour") => {
      const allItems = getAllItemsFlat();

      // Trouver les transferts liés à ce vol
      const linkedTransferIds = allItems
        .filter((item) => {
          return item.flightId === flightId;
        })
        .map((item) => {
          return item.linkedTransfers?.map((transfer) => transfer.transfertId);
        });

      if (linkedTransferIds.length === 0) return;

      // Séparer: vols même direction, transferts liés, reste
      const flightsSameDir = allItems.filter(
        (item) => item.section === "transport" && item.direction?.[direction]
      );

      const linkedTransfers = allItems.filter((item) =>
        linkedTransferIds.flat().includes(item.transfertId)
      );

      const otherItems = allItems.filter(
        (item) =>
          !flightsSameDir.includes(item) && !linkedTransfers.includes(item)
      );

      // Nouvel ordre: vols même direction, puis transferts liés, puis le reste
      const newOrder = [
        ...flightsSameDir,
        ...linkedTransfers,
        ...otherItems,
      ].map((item, index) => ({ ...item, order: index }));

      setManualReorderedItems(newOrder);
    },
    [getAllItemsFlat]
  );

  return {
    items,
    activeFilter,
    handleFilterChange,
    expandedGroups,
    toggleGroupExpansion,
    closeAllGroups,
    reorderTransfersForFlight,
  };
};
