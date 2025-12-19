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

  const { getAllItemsFlat } = useOrganigrammeWithTemporary(tripData);

  // Sort items: filtered type first, then others
  // IMPORTANT: Assign new order values so OrganigrammeTable respects our sorting
  const items = useMemo(() => {
    const allItems = getAllItemsFlat();
    if (!activeFilter) return allItems;

    const filtered = allItems.filter((item) => item.section === activeFilter);
    const others = allItems.filter((item) => item.section !== activeFilter);

    // Assign new order values to respect filter sorting
    return [...filtered, ...others].map((item, index) => ({
      ...item,
      order: index,
    }));
  }, [getAllItemsFlat, activeFilter]);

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

  return {
    items,
    activeFilter,
    handleFilterChange,
    expandedGroups,
    toggleGroupExpansion,
    closeAllGroups,
  };
};
