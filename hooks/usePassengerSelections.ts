import { useState, useCallback, useMemo } from "react";
import {
  ReservationSelections,
  FlightPassengerSelection,
} from "@/types/reservation/passengerSelection";

export const usePassengerSelections = () => {
  const [selections, setSelections] = useState<ReservationSelections>({
    flights: [],
    transfers: [],
  });

  const updateFlightSelection = useCallback(
    (selection: FlightPassengerSelection) => {
      setSelections((prev) => {
        const existingIndex = prev.flights.findIndex(
          (f) =>
            f.flightId === selection.flightId &&
            f.direction === selection.direction
        );

        const newFlights = [...prev.flights];
        if (existingIndex >= 0) {
          newFlights[existingIndex] = selection;
        } else {
          newFlights.push(selection);
        }

        return {
          ...prev,
          flights: newFlights,
        };
      });
    },
    []
  );

  const updateTransferSelection = useCallback(
    (selection: FlightPassengerSelection) => {
      setSelections((prev) => {
        const existingIndex = prev.transfers.findIndex(
          (t) =>
            t.flightId === selection.flightId &&
            t.direction === selection.direction
        );

        const newTransfers = [...prev.transfers];
        if (existingIndex >= 0) {
          newTransfers[existingIndex] = selection;
        } else {
          newTransfers.push(selection);
        }

        return {
          ...prev,
          transfers: newTransfers,
        };
      });
    },
    []
  );

  const removeFlightSelection = useCallback(
    (flightId: string, direction: "aller" | "retour") => {
      setSelections((prev) => ({
        ...prev,
        flights: prev.flights.filter(
          (f) => !(f.flightId === flightId && f.direction === direction)
        ),
      }));
    },
    []
  );

  const removeTransferSelection = useCallback(
    (transferId: string, direction: "aller" | "retour") => {
      setSelections((prev) => ({
        ...prev,
        transfers: prev.transfers.filter(
          (t) => !(t.flightId === transferId && t.direction === direction)
        ),
      }));
    },
    []
  );

  const getFlightSelection = useCallback(
    (
      flightId: string,
      direction: "aller" | "retour"
    ): FlightPassengerSelection | undefined => {
      return selections.flights.find(
        (f) => f.flightId === flightId && f.direction === direction
      );
    },
    [selections.flights]
  );

  const getTransferSelection = useCallback(
    (
      transferId: string,
      direction: "aller" | "retour"
    ): FlightPassengerSelection | undefined => {
      return selections.transfers.find(
        (t) => t.flightId === transferId && t.direction === direction
      );
    },
    [selections.transfers]
  );

  const clearAllSelections = useCallback(() => {
    setSelections({
      flights: [],
      transfers: [],
    });
  }, []);

  const totalFlightsPrice = useMemo(() => {
    return selections.flights.reduce((sum, f) => sum + f.totalPrice, 0);
  }, [selections.flights]);

  const totalTransfersPrice = useMemo(() => {
    return selections.transfers.reduce((sum, t) => sum + t.totalPrice, 0);
  }, [selections.transfers]);

  const totalPrice = useMemo(() => {
    return totalFlightsPrice + totalTransfersPrice;
  }, [totalFlightsPrice, totalTransfersPrice]);

  // Check if a passenger is already assigned to any flight (for the given direction)
  const isPassengerAssignedToOtherFlight = useCallback(
    (
      passengerKey: string, // `${type}-${index}`
      currentFlightId: string,
      direction: "aller" | "retour"
    ): { isAssigned: boolean; flightId?: string } => {
      const flightsForDirection = selections.flights.filter(
        (f) => f.direction === direction && f.flightId !== currentFlightId
      );

      for (const flight of flightsForDirection) {
        const found = flight.assignments.find(
          (a) => `${a.passengerType}-${a.passengerIndex}` === passengerKey
        );
        if (found) {
          return { isAssigned: true, flightId: flight.flightId };
        }
      }

      return { isAssigned: false };
    },
    [selections.flights]
  );

  // Get all assigned passengers for a specific direction (across all flights)
  const getAssignedPassengersForDirection = useCallback(
    (direction: "aller" | "retour"): Set<string> => {
      const assigned = new Set<string>();

      selections.flights
        .filter((f) => f.direction === direction)
        .forEach((flight) => {
          flight.assignments.forEach((a) => {
            assigned.add(`${a.passengerType}-${a.passengerIndex}`);
          });
        });

      return assigned;
    },
    [selections.flights]
  );

  // Get passengers assigned to other flights (excluding current flight)
  const getPassengersAssignedToOtherFlights = useCallback(
    (currentFlightId: string, direction: "aller" | "retour"): Set<string> => {
      const assigned = new Set<string>();

      selections.flights
        .filter((f) => f.direction === direction && f.flightId !== currentFlightId)
        .forEach((flight) => {
          flight.assignments.forEach((a) => {
            assigned.add(`${a.passengerType}-${a.passengerIndex}`);
          });
        });

      return assigned;
    },
    [selections.flights]
  );

  // Update notes for a flight selection
  const updateFlightNotes = useCallback(
    (flightId: string, direction: "aller" | "retour", notes: string) => {
      setSelections((prev) => ({
        ...prev,
        flights: prev.flights.map((f) =>
          f.flightId === flightId && f.direction === direction
            ? { ...f, notes }
            : f
        ),
      }));
    },
    []
  );

  // Update notes for a transfer selection
  const updateTransferNotes = useCallback(
    (transferId: string, direction: "aller" | "retour", notes: string) => {
      setSelections((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) =>
          t.flightId === transferId && t.direction === direction
            ? { ...t, notes }
            : t
        ),
      }));
    },
    []
  );

  return {
    selections,
    setSelections,
    updateFlightSelection,
    updateTransferSelection,
    removeFlightSelection,
    removeTransferSelection,
    getFlightSelection,
    getTransferSelection,
    clearAllSelections,
    totalFlightsPrice,
    totalTransfersPrice,
    totalPrice,
    isPassengerAssignedToOtherFlight,
    getAssignedPassengersForDirection,
    getPassengersAssignedToOtherFlights,
    updateFlightNotes,
    updateTransferNotes,
  };
};

export type UsePassengerSelectionsReturn = ReturnType<
  typeof usePassengerSelections
>;
