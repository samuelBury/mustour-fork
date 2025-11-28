"use client";

import { useState, useMemo, useCallback } from "react";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { RowActionProps } from "@/components/shared/OrganigrammeTable/types";
import { ReservationRowActions } from "./ReservationRowActions";
import { ExpandedFlightContent } from "./ExpandedFlightContent";
import { FlightItemWithMeta, mergeAllItems } from "./flightSearchResultsUtils";
import { OrganigrammeItem } from "@/types/trip";
import { FlightSearchResponse } from "@/types/reservation/flightSearch";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";
import { TripDataFromServer } from "@/lib/trip/helpers";

interface FlightSearchResultsProps {
  tripData?: TripDataFromServer;
  searchResults: FlightSearchResponse;
  searchDirection: "aller" | "retour";
  passengers?: PassengerInfo[];
  selections?: ReservationSelections;
  onSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
}

export const FlightSearchResults = ({
  tripData,
  searchResults,
  searchDirection,
  passengers,
  selections,
  onSelectionChange,
}: FlightSearchResultsProps) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const toggleGroupExpansion = useCallback((type: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  }, []);

  const mergedItemsWithMeta = useMemo(() => {
    const flights =
      searchDirection === "aller"
        ? searchResults.data?.outbound || []
        : searchResults.data?.return || [];
    return mergeAllItems(tripData, flights, searchDirection);
  }, [
    tripData,
    searchResults.data?.outbound,
    searchResults.data?.return,
    searchDirection,
  ]);

  const itemsForTable = useMemo(
    () => mergedItemsWithMeta.map((m) => m.item),
    [mergedItemsWithMeta]
  );

  const metaByItemId = useMemo(() => {
    const map = new Map<string, FlightItemWithMeta>();
    mergedItemsWithMeta.forEach((m) => {
      if (m.item.id) {
        map.set(m.item.id, m);
      }
    });
    return map;
  }, [mergedItemsWithMeta]);

  // Calculate IDs of items with confirmed selections (to keep them at top of their group)
  const confirmedItemIds = useMemo(() => {
    if (!selections) return [];

    return selections.flights
      .map((s) => {
        // Find the item matching this selection
        const item = mergedItemsWithMeta.find(
          (m) =>
            (m.item.flightId === s.flightId ||
              m.item.id?.includes(s.flightId)) &&
            ((m.item.direction?.aller && s.direction === "aller") ||
              (m.item.direction?.retour && s.direction === "retour"))
        );
        return item ? `${item.item.section}-${item.item.id}` : null;
      })
      .filter((id): id is string => id !== null);
  }, [selections, mergedItemsWithMeta]);

  const getSelectionForItem = useCallback(
    (item: OrganigrammeItem): FlightPassengerSelection | undefined => {
      if (!selections) return undefined;

      const direction =
        item.direction?.aller === true
          ? "aller"
          : item.direction?.retour === true
          ? "retour"
          : searchDirection;

      const flightId = item.flightId || item.transfertId || item.id || "";

      if (item.section === "transfert") {
        return selections.transfers.find(
          (t) => t.flightId === flightId && t.direction === direction
        );
      }

      return selections.flights.find(
        (f) => f.flightId === flightId && f.direction === direction
      );
    },
    [selections, searchDirection]
  );

  const handleItemSelect = useCallback(
    (item: OrganigrammeItem) => {
      const meta = metaByItemId.get(item.id || "");

      // Only allow selection for search results with prices
      if (!meta?.prices?.length || meta.isFromTrip) return;

      const key = `${item.section}-${item.id}`;

      // Toggle: if already selected, deselect
      if (selectedItemId === key) {
        setSelectedItemId(null);
        return;
      }

      setSelectedItemId(key);
    },
    [selectedItemId, metaByItemId]
  );

  // Compute passengers assigned to other flights for cross-flight tracking
  const getPassengersAssignedToOtherFlights = useCallback(
    (currentFlightId: string, direction: "aller" | "retour"): Set<string> => {
      const assigned = new Set<string>();
      if (!selections) return assigned;

      selections.flights
        .filter(
          (f) => f.direction === direction && f.flightId !== currentFlightId
        )
        .forEach((flight) => {
          flight.assignments.forEach((a) => {
            assigned.add(`${a.passengerType}-${a.passengerIndex}`);
          });
        });

      return assigned;
    },
    [selections]
  );

  // Get transfer selection by transfer ID
  const getTransferSelection = useCallback(
    (
      transferId: string,
      direction: "aller" | "retour"
    ): FlightPassengerSelection | undefined => {
      if (!selections) return undefined;
      return selections.transfers.find(
        (t) => t.flightId === transferId && t.direction === direction
      );
    },
    [selections]
  );

  // Gérer la confirmation de toutes les sélections (vol + transferts)
  const handleConfirmAll = useCallback(
    (
      flightSelection: FlightPassengerSelection | null,
      transferSelections: FlightPassengerSelection[]
    ) => {
      if (!onSelectionChange) return;

      // Confirmer la sélection du vol
      if (flightSelection) {
        onSelectionChange(flightSelection, "flight");
      }

      // Confirmer les sélections des transferts
      transferSelections.forEach((transferSelection) => {
        onSelectionChange(transferSelection, "transfer");
      });
    },
    [onSelectionChange]
  );

  const renderExpandedContent = useCallback(
    (item: OrganigrammeItem) => {
      const meta = metaByItemId.get(item.id || "");
      if (!meta?.prices || !passengers) return null;

      const flightId = item.flightId || item.transfertId || item.id || "";
      const direction = item.direction?.aller ? "aller" : "retour";
      const currentSelection = getSelectionForItem(item);
      const passengersAssignedToOtherFlights =
        getPassengersAssignedToOtherFlights(flightId, direction);

      return (
        <ExpandedFlightContent
          flight={{
            flightId,
            direction,
            departureCity: item.departureCity as string,
            arrivalCity: item.arrivalCity as string,
            departureDate: item.departureDate as string,
          }}
          prices={meta.prices}
          passengers={passengers}
          currentFlightSelection={currentSelection}
          passengersAssignedToOtherFlights={passengersAssignedToOtherFlights}
          flightSnapshot={meta.originalFlight}
          linkedTransfers={meta.linkedTransfers || []}
          getTransferSelection={getTransferSelection}
          onConfirmAll={handleConfirmAll}
          onClose={() => setSelectedItemId(null)}
        />
      );
    },
    [
      metaByItemId,
      passengers,
      getSelectionForItem,
      getPassengersAssignedToOtherFlights,
      getTransferSelection,
      handleConfirmAll,
    ]
  );

  const renderRowActions = useCallback(
    ({ item }: RowActionProps) => {
      const meta = metaByItemId.get(item.id || "");
      const currentSelection = getSelectionForItem(item);

      return (
        <ReservationRowActions
          item={item}
          isFromTrip={meta?.isFromTrip || false}
          currentSelection={currentSelection}
        />
      );
    },
    [metaByItemId, getSelectionForItem]
  );

  if (itemsForTable.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">Aucun resultat trouve</div>
    );
  }

  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold mb-2 text-gray-700">
        {searchDirection === "aller" ? "Vols Aller" : "Vols Retour"}
      </h3>
      <OrganigrammeTable
        items={itemsForTable}
        renderRowActions={renderRowActions}
        expandedGroups={expandedGroups}
        onToggleExpansion={toggleGroupExpansion}
        selectedItemId={selectedItemId || undefined}
        onItemSelect={handleItemSelect}
        renderExpandedContent={renderExpandedContent}
        confirmedItemIds={confirmedItemIds}
        emptyMessage="Aucun resultat"
      />
    </div>
  );
};
