"use client";

/**
 * HotelSearchResults - Container pour les résultats de recherche d'hôtels.
 *
 * Affiche la liste des hôtels, puis après sélection, affiche les chambres
 * filtrées par slot de chambre du formulaire avec le wizard de sélection.
 */

import { Loader2, AlertCircle, Building2 } from "lucide-react";
import HotelList from "./HotelList";
import FilteredRoomsDisplay from "./FilteredRoomsDisplay";
import { HotelSearchState } from "./useMultiRoomHotelSearch";
import { HotelWithRooms } from "@/types/reservation/hotelSearch";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";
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
  /** Date d'arrivee (ISO string) */
  checkInDate: string;
  /** Date de depart (ISO string) */
  checkOutDate: string;
  /** Callback quand toutes les chambres sont selectionnees et validees */
  onValidateSelection?: (selection: Omit<WizardHotelSelection, "id">) => void;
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
 * Affiche un message quand aucun hôtel n'est trouvé.
 */
const EmptyResultsState = () => {
  return (
    <div className="flex flex-col items-center justify-center py-12 bg-gray-50 border border-gray-200 rounded-lg">
      <Building2 className="w-12 h-12 text-gray-400 mb-4" />
      <p className="text-gray-700 text-lg font-medium">Aucun hôtel trouvé</p>
      <p className="text-gray-500 text-sm mt-1">
        Modifiez vos critères de recherche et réessayez
      </p>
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
  checkInDate,
  checkOutDate,
  onValidateSelection,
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
    console.log("state.hotels", state.hotels);
    if (state.hotels.length === 0) {
      return <EmptyResultsState />;
    }
    return <HotelList hotels={state.hotels} onSelectHotel={onSelectHotel} />;
  }

  // Hôtel sélectionné: afficher le wizard de sélection des chambres
  if (state.phase === "selected" && state.selectedHotel) {
    return (
      <FilteredRoomsDisplay
        hotel={state.selectedHotel}
        roomSlots={roomSlots}
        passengers={passengers}
        checkInDate={checkInDate}
        checkOutDate={checkOutDate}
        onValidateSelection={onValidateSelection}
      />
    );
  }

  return null;
};

export default HotelSearchResults;
