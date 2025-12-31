import { useState, useMemo, useCallback } from "react";
import { useOrganigrammeWithTemporary } from "@/hooks/organigram/useOrganigrammeWithTemporary";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";
import { TripDataFromServer } from "@/lib/trip/helpers";
import { PassengerDateFilter } from "@/types/reservation/passengerSelection";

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
  tripData: TripDataFromServer | null | undefined,
  passengerDateFilter?: PassengerDateFilter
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

    let allItems = getAllItemsFlat();

    // Filtre par dates des passagers sélectionnés
    if (
      passengerDateFilter &&
      (passengerDateFilter.departureDates.length > 0 ||
        passengerDateFilter.returnDates.length > 0)
    ) {
      allItems = allItems.filter((item) => {
        // Garder hébergement et autres sections
        if (item.section !== "transport" && item.section !== "transfert") {
          return true;
        }

        // Extraire la date au format YYYY-MM-DD
        const itemDate =
          typeof item.departureDate === "string"
            ? item.departureDate.split("T")[0]
            : "";
        if (!itemDate) return true;

        if (item.direction?.aller) {
          // Aller: afficher si la date match une date de départ
          return passengerDateFilter.departureDates.some(
            (d) => d.split("T")[0] === itemDate
          );
        }
        if (item.direction?.retour) {
          // Retour: afficher si la date match une date de retour
          return passengerDateFilter.returnDates.some(
            (d) => d.split("T")[0] === itemDate
          );
        }
        return true;
      });
    }

    if (!activeFilter) return allItems;

    const filtered = allItems.filter((item) => item.section === activeFilter);
    const others = allItems.filter((item) => item.section !== activeFilter);

    // Assign new order values to respect filter sorting
    return [...filtered, ...others].map((item, index) => ({
      ...item,
      order: index,
    }));
  }, [getAllItemsFlat, activeFilter, manualReorderedItems, passengerDateFilter]);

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
