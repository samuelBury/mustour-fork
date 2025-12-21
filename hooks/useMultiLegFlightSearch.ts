import { useState, useCallback, useMemo } from "react";
import {
  FlightSearchFormData,
  MultiLegSearchState,
} from "@/components/Reservation/FlightSearchForm/types";

interface LegDefinition {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  direction: "aller" | "retour";
  label: string;
  departureAirport: string;
  arrivalAirport: string;
}

interface UseMultiLegFlightSearchProps {
  formData: FlightSearchFormData;
}

interface UseMultiLegFlightSearchReturn {
  state: MultiLegSearchState;
  currentLegDefinition: LegDefinition | null;
  searchCurrentLeg: () => Promise<void>;
  resetSearch: () => void;
  canSearchNextLeg: boolean;
  goToNextLeg: () => Promise<void>;
  goToPreviousLeg: () => void;
  hasNextLeg: boolean;
  hasPreviousLeg: boolean;
}

const buildLegDefinitions = (
  formData: FlightSearchFormData
): LegDefinition[] => {
  const { tripType, legs, returnDate } = formData;
  const definitions: LegDefinition[] = [];

  if (tripType === "ONE_WAY") {
    const leg = legs[0];
    definitions.push({
      departureCity: leg.departureCity,
      arrivalCity: leg.arrivalCity,
      departureDate: leg.departureDate,
      direction: "aller",
      label: "Aller",
      departureAirport: leg.departureAirport,
      arrivalAirport: leg.arrivalAirport,
    });
  } else if (tripType === "RETURN_TRIP") {
    const leg = legs[0];
    definitions.push({
      departureCity: leg.departureCity,
      arrivalCity: leg.arrivalCity,
      departureDate: leg.departureDate,
      direction: "aller",
      label: "Aller",
      departureAirport: leg.departureAirport,
      arrivalAirport: leg.arrivalAirport,
    });

    // Toujours créer le leg retour pour RETURN_TRIP
    definitions.push({
      departureCity: leg.arrivalCity,
      arrivalCity: leg.departureCity,
      departureDate: returnDate || "",
      direction: "retour",
      label: "Retour",
      departureAirport: leg.arrivalAirport,
      arrivalAirport: leg.departureAirport,
    });
  } else if (tripType === "MULTI_DESTINATION") {
    legs.forEach((leg, index) => {
      definitions.push({
        departureCity: leg.departureCity,
        arrivalCity: leg.arrivalCity,
        departureDate: leg.departureDate,
        direction: index === 0 ? "aller" : "retour",
        label: `Étape ${index + 1}`,
        departureAirport: leg.departureAirport,
        arrivalAirport: leg.arrivalAirport,
      });
    });
  }

  return definitions;
};

export const useMultiLegFlightSearch = ({
  formData,
}: UseMultiLegFlightSearchProps): UseMultiLegFlightSearchReturn => {
  const legDefinitions = useMemo(
    () => buildLegDefinitions(formData),
    [formData]
  );

  const [state, setState] = useState<Omit<MultiLegSearchState, "totalLegs">>({
    currentLegIndex: 0,
    legResults: [],
    isSearching: false,
    error: null,
  });

  // totalLegs est calculé directement depuis legDefinitions pour être toujours à jour
  const stateWithTotalLegs: MultiLegSearchState = {
    ...state,
    totalLegs: legDefinitions.length,
  };

  const currentLegDefinition = useMemo(
    () => legDefinitions[state.currentLegIndex] || null,
    [legDefinitions, state.currentLegIndex]
  );

  const searchLeg = useCallback(
    async (legIndex: number) => {
      const legDef = legDefinitions[legIndex];
      if (!legDef) return;

      setState((prev) => ({ ...prev, isSearching: true, error: null }));

      try {
        const response = await fetch("/api/reservation/flight/leg", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            departureCity: legDef.departureCity,
            arrivalCity: legDef.arrivalCity,
            departureDate: legDef.departureDate,
            seatClass: formData.seatClass,
            direction: legDef.direction,
            departureAirport: legDef.departureAirport,
            arrivalAirport: legDef.arrivalAirport,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Erreur lors de la recherche");
        }

        setState((prev) => {
          const newLegResults = [...prev.legResults];
          newLegResults[legIndex] = data.data || [];
          return {
            ...prev,
            legResults: newLegResults,
            isSearching: false,
          };
        });
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isSearching: false,
          error: error instanceof Error ? error.message : "Erreur inconnue",
        }));
      }
    },
    [legDefinitions, formData.seatClass]
  );

  const searchCurrentLeg = useCallback(async () => {
    await searchLeg(state.currentLegIndex);
  }, [searchLeg, state.currentLegIndex]);

  const resetSearch = useCallback(() => {
    setState({
      currentLegIndex: 0,
      legResults: [],
      isSearching: false,
      error: null,
    });
  }, []);

  const canSearchNextLeg = useMemo(
    () =>
      state.currentLegIndex < legDefinitions.length &&
      !state.isSearching &&
      currentLegDefinition !== null,
    [
      state.currentLegIndex,
      legDefinitions.length,
      state.isSearching,
      currentLegDefinition,
    ]
  );

  const goToNextLeg = useCallback(async () => {
    if (state.currentLegIndex < legDefinitions.length - 1) {
      const nextIndex = state.currentLegIndex + 1;
      setState((prev) => ({
        ...prev,
        currentLegIndex: nextIndex,
      }));
      // Lancer la recherche pour l'étape suivante si pas encore faite
      if (!state.legResults[nextIndex]) {
        await searchLeg(nextIndex);
      }
    }
  }, [
    state.currentLegIndex,
    state.legResults,
    legDefinitions.length,
    searchLeg,
  ]);

  const goToPreviousLeg = useCallback(() => {
    if (state.currentLegIndex > 0) {
      setState((prev) => ({
        ...prev,
        currentLegIndex: prev.currentLegIndex - 1,
      }));
    }
  }, [state.currentLegIndex]);

  const hasNextLeg = state.currentLegIndex < legDefinitions.length - 1;
  const hasPreviousLeg = state.currentLegIndex > 0;

  return {
    state: stateWithTotalLegs,
    currentLegDefinition,
    searchCurrentLeg,
    resetSearch,
    canSearchNextLeg,
    goToNextLeg,
    goToPreviousLeg,
    hasNextLeg,
    hasPreviousLeg,
  };
};
