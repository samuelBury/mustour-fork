"use client";

import { useState, useCallback } from "react";
import { PassengerSelectionPanel } from "./PassengerSelectionPanel";
import {
  FlightSeatPrice,
  FlightSearchResult,
} from "@/types/reservation/flightSearch";
import {
  PassengerInfo,
  FlightPassengerSelection,
  PassengerSeatAssignment,
} from "@/types/reservation/passengerSelection";
import Button from "@/components/Button";
import { ProductNoteEditor } from "@/components/Quote/ProductNoteEditor";

// Types pour les sélections en attente
interface PendingSelection {
  assignments: PassengerSeatAssignment[];
  totalPrice: number;
  notes?: string;
}

// Contexte du vol (props groupées)
export interface FlightContext {
  flightId: string;
  direction: "aller" | "retour";
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
}

export interface ExpandedFlightContentProps {
  flight: FlightContext;
  prices: FlightSeatPrice[];
  passengers: PassengerInfo[];
  currentFlightSelection?: FlightPassengerSelection;
  passengersAssignedToOtherItems: Set<string>;
  flightSnapshot?: FlightSearchResult;
  onConfirm: (selection: FlightPassengerSelection | null) => void;
  onClose: () => void;
}

// Composant pour le contenu déplié avec bouton unique de confirmation
export const ExpandedFlightContent = ({
  flight,
  prices,
  passengers,
  currentFlightSelection,
  passengersAssignedToOtherItems,
  flightSnapshot,
  onConfirm,
  onClose,
}: ExpandedFlightContentProps) => {
  // État pour la sélection (inclut notes)
  const [pendingSelection, setPendingSelection] =
    useState<PendingSelection | null>(() =>
      currentFlightSelection
        ? {
            assignments: currentFlightSelection.assignments,
            totalPrice: currentFlightSelection.totalPrice,
            notes: currentFlightSelection.notes,
          }
        : null
    );

  // Gérer les changements d'assignation (préserve les notes)
  const handleAssignmentsChange = useCallback(
    (assignments: PassengerSeatAssignment[], totalPrice: number) => {
      setPendingSelection((prev) => ({
        assignments,
        totalPrice,
        notes: prev?.notes ?? currentFlightSelection?.notes,
      }));
    },
    [currentFlightSelection?.notes]
  );

  // Gérer les changements de notes
  const handleNotesChange = useCallback(
    (notes: string) => {
      setPendingSelection((prev) => {
        if (prev) {
          return { ...prev, notes };
        }
        return {
          assignments: currentFlightSelection?.assignments || [],
          totalPrice: currentFlightSelection?.totalPrice || 0,
          notes,
        };
      });
    },
    [currentFlightSelection]
  );

  // Confirmer la sélection
  const handleConfirm = useCallback(() => {
    const selection: FlightPassengerSelection | null =
      pendingSelection && pendingSelection.assignments.length > 0
        ? {
            flightId: flight.flightId,
            direction: flight.direction,
            assignments: pendingSelection.assignments,
            totalPrice: pendingSelection.totalPrice,
            flightSnapshot,
            departureCity: flight.departureCity,
            arrivalCity: flight.arrivalCity,
            departureDate: flight.departureDate,
            notes: pendingSelection.notes || undefined,
          }
        : null;

    onConfirm(selection);
    onClose();
  }, [pendingSelection, flight, flightSnapshot, onConfirm, onClose]);

  return (
    <div className="space-y-4">
      {/* Panel de sélection */}
      <PassengerSelectionPanel
        flightId={flight.flightId}
        direction={flight.direction}
        prices={prices}
        passengers={passengers}
        currentSelection={currentFlightSelection}
        onSelectionChange={() => {}}
        onClose={() => {}}
        inline={true}
        passengersAssignedToOtherItems={passengersAssignedToOtherItems}
        departureCity={flight.departureCity}
        arrivalCity={flight.arrivalCity}
        departureDate={flight.departureDate}
        flightSnapshot={flightSnapshot}
        hideConfirmButton={true}
        onAssignmentsChange={handleAssignmentsChange}
      />

      {/* Notes */}
      <div className="w-fit">
        <ProductNoteEditor
          notes={pendingSelection?.notes ?? currentFlightSelection?.notes ?? ""}
          passengers={passengers}
          onChange={handleNotesChange}
          hideSaveButton={true}
          placeholder="Ajouter une note..."
        />
      </div>

      {/* Bouton de confirmation */}
      <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
        <div className="text-sm">
          <span className="text-gray-500">Total :</span>{" "}
          <span className="font-semibold">
            {pendingSelection?.totalPrice || 0}€
          </span>
        </div>
        <Button onClick={handleConfirm} type="button">
          Confirmer
        </Button>
      </div>
    </div>
  );
};
