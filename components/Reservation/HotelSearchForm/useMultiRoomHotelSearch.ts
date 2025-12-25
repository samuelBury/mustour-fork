/**
 * Hook pour la recherche d'hôtels avec sélection.
 *
 * Étape 1: Recherche et sélection d'un hôtel uniquement.
 * La sélection des chambres sera ajoutée dans une étape ultérieure.
 */

import { useState, useCallback } from "react";
import { PassengerInfo } from "@/types/reservation/passengerSelection";
import { HotelWithRooms } from "@/types/reservation/hotelSearch";
import { HotelSearchFormState } from "./types";

// =============================================================================
// Types
// =============================================================================

/**
 * Phases de la recherche d'hôtels.
 */
export type SearchPhase = "idle" | "searching" | "results" | "selected";

/**
 * État de la recherche.
 */
export interface HotelSearchState {
  phase: SearchPhase;
  hotels: HotelWithRooms[];
  selectedHotel: HotelWithRooms | null;
  isSearching: boolean;
  error: string | null;
}

interface UseHotelSearchProps {
  formData: HotelSearchFormState;
  passengers: PassengerInfo[];
}

interface UseHotelSearchReturn {
  /** État de la recherche */
  state: HotelSearchState;
  /** Lance la recherche d'hôtels */
  searchHotels: () => Promise<void>;
  /** Sélectionne un hôtel */
  selectHotel: (hotel: HotelWithRooms) => void;
  /** Réinitialise la recherche */
  resetSearch: () => void;
}

// =============================================================================
// État initial
// =============================================================================

const initialState: HotelSearchState = {
  phase: "idle",
  hotels: [],
  selectedHotel: null,
  isSearching: false,
  error: null,
};

// =============================================================================
// Hook
// =============================================================================

export const useMultiRoomHotelSearch = ({
  formData,
  passengers,
}: UseHotelSearchProps): UseHotelSearchReturn => {
  const [state, setState] = useState<HotelSearchState>(initialState);

  /**
   * Lance la recherche d'hôtels.
   * Retourne tous les hôtels avec leurs chambres et prix.
   * Le filtrage par capacité se fait côté frontend.
   */
  const searchHotels = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      isSearching: true,
      error: null,
      phase: "searching",
    }));

    try {
      const response = await fetch("/api/reservation/hosting/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkInDate: formData.checkInDate,
          checkOutDate: formData.checkOutDate,
          city: formData.location,
          rating: formData.stars || undefined,
        }),
      });

      const data = await response.json();
      console.log("data", data.data);

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la recherche");
      }

      setState((prev) => ({
        ...prev,
        hotels: data.data || [],
        isSearching: false,
        phase: "results",
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isSearching: false,
        error: error instanceof Error ? error.message : "Erreur inconnue",
        phase: "idle",
      }));
    }
  }, [formData]);

  /**
   * Sélectionne un hôtel.
   */
  const selectHotel = useCallback((hotel: HotelWithRooms) => {
    setState((prev) => ({
      ...prev,
      selectedHotel: hotel,
      phase: "selected",
    }));
  }, []);

  /**
   * Réinitialise la recherche.
   */
  const resetSearch = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    searchHotels,
    selectHotel,
    resetSearch,
  };
};
