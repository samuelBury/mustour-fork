/**
 * Utilitaires pour FlightSearchResults
 *
 * Ce fichier contient les fonctions de conversion et de fusion des donnees
 * pour l'affichage des resultats de recherche de vols.
 */

import { OrganigrammeItem } from "@/types/trip";
import { TripDataFromServer } from "@/lib/trip/helpers";
import { FlightSearchResult, FlightSeatPrice, LinkedTransfer } from "@/types/reservation/flightSearch";

/**
 * Metadonnees associees a un item dans la table
 * Permet de distinguer les items du voyage des resultats de recherche
 */
export interface FlightItemWithMeta {
  item: OrganigrammeItem;
  isFromTrip: boolean;
  isSearchResult: boolean;
  searchDirection?: "aller" | "retour";
  prices?: FlightSeatPrice[];
  originalFlight?: FlightSearchResult;
  linkedTransfers?: LinkedTransfer[];
}

/**
 * Convertit les vols d'un voyage en items d'organigramme
 */
export const convertTripFlightsToOrganigramme = (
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

/**
 * Convertit les transferts d'un voyage en items d'organigramme
 */
export const convertTripTransfersToOrganigramme = (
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

/**
 * Convertit les hebergements d'un voyage en items d'organigramme
 */
export const convertTripAccommodationsToOrganigramme = (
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

/**
 * Convertit les resultats de recherche en items d'organigramme
 */
export const convertSearchResultsToOrganigramme = (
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
    linkedTransfers: flight.linkedTransfers,
  }));
};

/**
 * Fusionne les items du voyage avec les resultats de recherche
 *
 * Cette fonction:
 * 1. Exclut les vols du voyage qui sont deja dans les resultats de recherche
 * 2. Convertit tous les types d'items en format uniforme
 * 3. Trie par ordre chronologique
 */
export const mergeAllItems = (
  tripData: TripDataFromServer | undefined,
  searchResults: FlightSearchResult[],
  searchDirection: "aller" | "retour"
): FlightItemWithMeta[] => {
  // IDs des vols dans les resultats de recherche pour eviter les doublons
  const searchResultFlightIds = new Set(
    searchResults.map((flight) => flight.id)
  );

  // Convertir les items du voyage (en excluant les doublons)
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

  // Convertir les resultats de recherche
  const searchItems = convertSearchResultsToOrganigramme(
    searchResults,
    searchDirection,
    0
  );

  // Fusionner et trier par ordre
  const allItems = [
    ...tripFlights,
    ...tripTransfers,
    ...tripAccommodations,
    ...searchItems,
  ];

  return allItems.sort((a, b) => (a.item.order ?? 0) - (b.item.order ?? 0));
};
