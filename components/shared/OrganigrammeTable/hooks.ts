import { useMemo, useCallback } from "react";
import { OrganigrammeItem } from "@/types/trip";
import { getItemType } from "./utils";

/**
 * Hook for managing item ordering and grouping in the organigramme table
 */
export const useItemOrdering = (
  items: OrganigrammeItem[],
  onReorderItems: (newItems: OrganigrammeItem[]) => void
) => {
  // Sort items by order property
  const orderedItems = useMemo(
    () => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [items]
  );

  // Group items by type, with special handling for transfers
  const grouped = useMemo(() => {
    return orderedItems.reduce<Record<string, OrganigrammeItem[]>>(
      (acc, item) => {
        const type = getItemType(item);

        // For transfers, group by date + direction
        if (item.section === "transfert") {
          // Normalize the date for grouping
          let departureDate = "no-date";
          if (item.departureDate) {
            try {
              const dateStr = item.departureDate as string;
              // Take only YYYY-MM-DD regardless of format
              departureDate = dateStr.substring(0, 10);
            } catch {
              departureDate = "no-date";
            }
          }

          // Determine the direction
          const direction = item.direction?.aller
            ? "aller"
            : item.direction?.retour
            ? "retour"
            : "no-direction";

          // Create a simple key based only on date and direction
          const groupKey = `transfert-${direction}-${departureDate}`;

          if (!acc[groupKey]) acc[groupKey] = [];
          acc[groupKey].push(item);
        } else {
          // For other types, keep grouping by type only
          if (!acc[type]) acc[type] = [];
          acc[type].push(item);
        }
        return acc;
      },
      {}
    );
  }, [orderedItems]);

  // Handle moving an item up or down
  const handleMove = useCallback(
    (index: number, direction: "up" | "down") => {
      const swapIndex = direction === "up" ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= orderedItems.length) return;

      const newList = [...orderedItems];
      [newList[index], newList[swapIndex]] = [
        newList[swapIndex],
        newList[index],
      ];
      onReorderItems(newList.map((item, i) => ({ ...item, order: i })));
    },
    [orderedItems, onReorderItems]
  );

  return { orderedItems, grouped, handleMove };
};
