"use client";

/**
 * HotelSearchResults - Container pour les résultats de recherche d'hôtels.
 *
 * Affiche la liste des hôtels, puis après sélection, affiche les chambres
 * filtrées par slot de chambre du formulaire.
 */

import { Loader2, AlertCircle } from "lucide-react";
import HotelList from "./HotelList";
import FilteredRoomsDisplay from "./FilteredRoomsDisplay";
import { HotelSearchState } from "./useMultiRoomHotelSearch";
import { HotelWithRooms, RoomWithPrices } from "@/types/reservation/hotelSearch";
import { RoomSlot, PassengerInfo } from "./types";

interface HotelSearchResultsProps {
  /** État de la recherche */
  state: HotelSearchState;
  /** Callback pour sélectionner un hôtel */
  onSelectHotel: (hotel: HotelWithRooms) => void;
  /** Slots de chambres avec leurs filtres */
  roomSlots: RoomSlot[];
  /** Liste des passagers pour calculer les prix */
  passengers: PassengerInfo[];
  /** Callback quand une chambre est selectionnee pour un slot */
  onRoomSelected?: (slotId: string, room: RoomWithPrices) => void;
}

/**
 * Affiche un loader pendant la recherche.
 */
const SearchingState = () => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
      <p className="text-gray-600 text-lg">Recherche en cours...</p>
      <p className="text-gray-400 text-sm mt-1">
        Veuillez patienter pendant que nous recherchons les meilleurs hôtels
      </p>
    </div>
  );
};

/**
 * Affiche un message d'erreur.
 */
const ErrorState = ({ error }: { error: string }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 bg-red-50 border border-red-200 rounded-lg">
      <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
      <p className="text-red-700 text-lg font-medium">Erreur de recherche</p>
      <p className="text-red-600 text-sm mt-1">{error}</p>
    </div>
  );
};

/**
 * Affiche la confirmation de sélection.
 */
const SelectedState = ({ hotel }: { hotel: HotelWithRooms }) => {
  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
          <svg
            className="w-6 h-6 text-emerald-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-emerald-800">
            Hôtel sélectionné
          </h3>
          <p className="text-emerald-600">{hotel.title}</p>
        </div>
      </div>
    </div>
  );
};

/**
 * Container principal pour les résultats de recherche.
 */
const HotelSearchResults = ({
  state,
  onSelectHotel,
  roomSlots,
  passengers,
  onRoomSelected,
}: HotelSearchResultsProps) => {
  // Phase idle: rien à afficher
  if (state.phase === "idle") {
    return null;
  }

  // Erreur
  if (state.error) {
    return <ErrorState error={state.error} />;
  }

  // Recherche en cours
  if (state.phase === "searching" || state.isSearching) {
    return <SearchingState />;
  }

  // Liste des hôtels
  if (state.phase === "results") {
    return <HotelList hotels={state.hotels} onSelectHotel={onSelectHotel} />;
  }

  // Hôtel sélectionné: afficher les chambres filtrées par slot
  if (state.phase === "selected" && state.selectedHotel) {
    return (
      <FilteredRoomsDisplay
        hotel={state.selectedHotel}
        roomSlots={roomSlots}
        passengers={passengers}
        onRoomSelected={onRoomSelected}
      />
    );
  }

  return null;
};

export default HotelSearchResults;
