"use client";

import { useState, useMemo, useCallback } from "react";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { RowActionProps } from "@/components/shared/OrganigrammeTable/types";
import { ReservationRowActions } from "./ReservationRowActions";
import { OrganigrammeItem } from "@/types/trip";
import {
  FlightSearchResponse,
  FlightSearchResult,
  FlightSeatPrice,
} from "@/types/reservation/flightSearch";
import { TripDataFromServer } from "@/lib/trip/helpers";

interface FlightSearchResultsProps {
  tripData?: TripDataFromServer;
  searchResults: FlightSearchResponse;

  searchDirection: "aller" | "retour";
}

interface FlightItemWithMeta {
  item: OrganigrammeItem;
  isFromTrip: boolean;
  isSearchResult: boolean;
  searchDirection?: "aller" | "retour";
  prices?: FlightSeatPrice[];
  originalFlight?: FlightSearchResult;
}

const convertTripFlightsToOrganigramme = (
  flights: TripDataFromServer["flights"]
): FlightItemWithMeta[] => {
  return flights.map((flight, idx) => ({
    item: {
      id: flight.id,
      dbId: flight.dbId,
      section: "transport" as const,
      flightId: flight.flightId,
      departureCity: flight.departureCity,
      arrivalCity: flight.arrivalCity,
      departureDate: flight.departureDate,
      departureTime: flight.departureTime,
      departureLocation: flight.departureLocation,
      arrivalLocation: flight.arrivalLocation,
      pax: flight.pax,
      order: flight.order ?? idx,
      direction: flight.direction,
      linkedTransfersCount: flight.linkedTransfersCount,
    },
    isFromTrip: true,
    isSearchResult: false,
  }));
};

const convertTripTransfersToOrganigramme = (
  transfers: TripDataFromServer["transfers"]
): FlightItemWithMeta[] => {
  return transfers.map((transfer, idx) => ({
    item: {
      id: transfer.id,
      dbId: transfer.dbId,
      section: "transfert" as const,
      transfertId: transfer.transfertId,
      departureCity: transfer.departureCity,
      arrivalCity: transfer.arrivalCity,
      departureDate: transfer.departureDate,
      departureCountry: transfer.departureCountry,
      arrivalCountry: transfer.arrivalCountry,
      transportNumber: transfer.transportNumber,
      pax: transfer.pax,
      order: transfer.order ?? 100 + idx,
      direction: transfer.direction,
    },
    isFromTrip: true,
    isSearchResult: false,
  }));
};

const convertTripAccommodationsToOrganigramme = (
  accommodations: TripDataFromServer["accommodations"]
): FlightItemWithMeta[] => {
  return accommodations.map((accommodation, idx) => ({
    item: {
      id: accommodation.id,
      dbId: accommodation.dbId,
      section: "hebergement" as const,
      hostingId: accommodation.hostingId,
      accommodationId: accommodation.id,
      title: accommodation.title,
      address: accommodation.address,
      city: accommodation.city,
      country: accommodation.country,
      pax: accommodation.pax,
      order: accommodation.order ?? 200 + idx,
      pricingPeriodId: accommodation.pricingPeriodId,
      partialPricings: accommodation.partialPricings,
    },
    isFromTrip: true,
    isSearchResult: false,
  }));
};

const convertSearchResultsToOrganigramme = (
  searchResults: FlightSearchResult[],
  direction: "aller" | "retour",
  startOrder: number
): FlightItemWithMeta[] => {
  return searchResults.map((flight, idx) => ({
    item: {
      id: `search-${flight.id}`,
      section: "transport" as const,
      flightId: flight.id,
      departureCity: flight.departureCity,
      arrivalCity: flight.arrivalCity,
      departureDate: flight.departureDate.toString(),
      departureTime: flight.departureTime,
      departureLocation: flight.departureLocation,
      arrivalLocation: flight.arrivalLocation,
      pax: flight.availableSeats,
      order: startOrder + idx,
      direction: direction === "aller" ? { aller: true } : { retour: true },
    },
    isFromTrip: false,
    isSearchResult: true,
    searchDirection: direction,
    prices: flight.prices,
    originalFlight: flight,
  }));
};

const mergeAllItems = (
  tripData: TripDataFromServer | undefined,
  searchResults: FlightSearchResult[],
  searchDirection: "aller" | "retour"
): FlightItemWithMeta[] => {
  // Créer un Set des flightIds des résultats de recherche pour filtrer les doublons
  const searchResultFlightIds = new Set(
    searchResults.map((flight) => flight.id)
  );

  console.log("searchResultFlightIds", searchResultFlightIds);

  console.log("tripData.flights", tripData?.flights);

  // Filtrer les vols du trip pour exclure ceux présents dans les résultats de recherche
  const tripFlights = tripData?.flights
    ? convertTripFlightsToOrganigramme(
        tripData.flights.filter(
          (flight) => !searchResultFlightIds.has(flight.flightId)
        )
      )
    : [];
  const tripTransfers = tripData?.transfers
    ? convertTripTransfersToOrganigramme(tripData.transfers)
    : [];
  const tripAccommodations = tripData?.accommodations
    ? convertTripAccommodationsToOrganigramme(tripData.accommodations)
    : [];

  const searchItems = convertSearchResultsToOrganigramme(
    searchResults,
    searchDirection,
    0
  );

  // Merge all items and sort by order
  const allItems = [
    ...tripFlights,
    ...tripTransfers,
    ...tripAccommodations,
    ...searchItems,
  ];

  return allItems.sort((a, b) => (a.item.order ?? 0) - (b.item.order ?? 0));
};

export const FlightSearchResults = ({
  tripData,
  searchResults,
  searchDirection,
}: FlightSearchResultsProps) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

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

  const renderRowActions = useCallback(
    ({ item }: RowActionProps) => {
      const meta = metaByItemId.get(item.id || "");

      return (
        <ReservationRowActions
          item={item}
          isFromTrip={meta?.isFromTrip || false}
          prices={meta?.prices}
        />
      );
    },
    [metaByItemId]
  );

  const noopReorder = useCallback(() => {}, []);
  const noopRemove = useCallback(() => {}, []);

  if (itemsForTable.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">Aucun résultat trouvé</div>
    );
  }

  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold mb-2 text-gray-700">
        {searchDirection === "aller" ? "Vols Aller" : "Vols Retour"}
      </h3>
      <OrganigrammeTable
        items={itemsForTable}
        onReorderItems={noopReorder}
        onRemoveItem={noopRemove}
        renderRowActions={renderRowActions}
        expandedGroups={expandedGroups}
        onToggleExpansion={toggleGroupExpansion}
        emptyMessage="Aucun résultat"
      />
    </div>
  );
};
