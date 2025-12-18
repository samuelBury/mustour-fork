"use client";

import { useState, useMemo, useCallback } from "react";
import { Bus } from "lucide-react";
import { PassengerSelectionPanel } from "./PassengerSelectionPanel";
import {
  FlightSeatPrice,
  FlightSearchResult,
  LinkedTransfer,
} from "@/types/reservation/flightSearch";
import {
  PassengerInfo,
  FlightPassengerSelection,
  PassengerSeatAssignment,
} from "@/types/reservation/passengerSelection";
import Button from "@/components/Button";
import { ProductNoteEditor } from "@/components/Quote/ProductNoteEditor";

// Helper: normalise la direction (ALLER/RETOUR -> aller/retour)
const normalizeDirection = (direction: string): "aller" | "retour" =>
  direction === "ALLER" ? "aller" : "retour";

// Types pour les sélections en attente
interface PendingSelection {
  assignments: PassengerSeatAssignment[];
  totalPrice: number;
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
  passengersAssignedToOtherFlights: Set<string>;
  flightSnapshot?: FlightSearchResult;
  linkedTransfers: LinkedTransfer[];
  onConfirmAll: (
    flightSelection: FlightPassengerSelection | null,
    transferSelections: FlightPassengerSelection[]
  ) => void;
  onClose: () => void;
}

// Composant pour le contenu déplié avec bouton unique de confirmation
export const ExpandedFlightContent = ({
  flight,
  prices,
  passengers,
  currentFlightSelection,
  passengersAssignedToOtherFlights,
  flightSnapshot,
  linkedTransfers,
  onConfirmAll,
  onClose,
}: ExpandedFlightContentProps) => {
  // État pour les sélections en attente
  const [pendingFlightSelection, setPendingFlightSelection] =
    useState<PendingSelection | null>(null);
  const [pendingTransferSelections, setPendingTransferSelections] = useState<
    Record<string, PendingSelection>
  >({});

  // État pour les notes (vol et transferts)
  const [flightNotes, setFlightNotes] = useState<string>(
    currentFlightSelection?.notes || ""
  );
  const [transferNotes, setTransferNotes] = useState<Record<string, string>>(
    {}
  );

  // Filtrer les transferts avec prix
  const linkedTransfersWithPrices = linkedTransfers.filter(
    (transfer) => transfer.prices && transfer.prices.length > 0
  );

  // Gérer les changements d'assignation du vol
  const handleFlightAssignmentsChange = useCallback(
    (assignments: PassengerSeatAssignment[], totalPrice: number) => {
      setPendingFlightSelection({ assignments, totalPrice });
    },
    []
  );

  // Gérer les changements d'assignation d'un transfert
  const handleTransferAssignmentsChange = useCallback(
    (transferId: string) =>
      (assignments: PassengerSeatAssignment[], totalPrice: number) => {
        setPendingTransferSelections((prev) => ({
          ...prev,
          [transferId]: { assignments, totalPrice },
        }));
      },
    []
  );

  // Calculer le total
  const totalPrice = useMemo(() => {
    let total = pendingFlightSelection?.totalPrice || 0;
    Object.values(pendingTransferSelections).forEach((selection) => {
      total += selection.totalPrice;
    });
    return total;
  }, [pendingFlightSelection, pendingTransferSelections]);

  // Confirmer toutes les sélections
  const handleConfirmAll = useCallback(() => {
    // Créer la sélection du vol
    const flightSelection: FlightPassengerSelection | null =
      pendingFlightSelection && pendingFlightSelection.assignments.length > 0
        ? {
            flightId: flight.flightId,
            direction: flight.direction,
            assignments: pendingFlightSelection.assignments,
            totalPrice: pendingFlightSelection.totalPrice,
            flightSnapshot,
            departureCity: flight.departureCity,
            arrivalCity: flight.arrivalCity,
            departureDate: flight.departureDate,
            notes: flightNotes || undefined,
          }
        : null;

    // Créer les sélections des transferts
    const transferSelections: FlightPassengerSelection[] = [];
    linkedTransfersWithPrices.forEach((transfer) => {
      const pending = pendingTransferSelections[transfer.id];
      if (pending && pending.assignments.length > 0) {
        const transferDirection = normalizeDirection(transfer.direction);
        transferSelections.push({
          flightId: transfer.id,
          direction: transferDirection,
          assignments: pending.assignments,
          totalPrice: pending.totalPrice,
          departureCity: transfer.departureCity,
          arrivalCity: transfer.arrivalCity,
          departureDate: new Date(transfer.departureDate).toISOString(),
          notes: transferNotes[transfer.id] || undefined,
        });
      }
    });

    onConfirmAll(flightSelection, transferSelections);
    onClose();
  }, [
    pendingFlightSelection,
    pendingTransferSelections,
    linkedTransfersWithPrices,
    flight,
    flightSnapshot,
    flightNotes,
    transferNotes,
    onConfirmAll,
    onClose,
  ]);

  return (
    <div className="space-y-4">
      {/* Panel de sélection du vol */}
      <PassengerSelectionPanel
        flightId={flight.flightId}
        direction={flight.direction}
        prices={prices}
        passengers={passengers}
        currentSelection={currentFlightSelection}
        onSelectionChange={() => {}}
        onClose={() => {}}
        inline={true}
        passengersAssignedToOtherFlights={passengersAssignedToOtherFlights}
        departureCity={flight.departureCity}
        arrivalCity={flight.arrivalCity}
        departureDate={flight.departureDate}
        flightSnapshot={flightSnapshot}
        hideConfirmButton={true}
        onAssignmentsChange={handleFlightAssignmentsChange}
      />

      {/* Notes pour le vol */}
      <div className="w-fit">
        <ProductNoteEditor
          notes={flightNotes}
          passengers={passengers}
          onChange={setFlightNotes}
          hideSaveButton={true}
          placeholder="Ajouter une note pour ce vol..."
        />
      </div>

      {/* Bouton unique de confirmation */}
      <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
        <div className="text-sm">
          <span className="text-gray-500">Total :</span>{" "}
          <span className="font-semibold">{totalPrice}€</span>
        </div>
        <Button onClick={handleConfirmAll} type="button">
          Confirmer
        </Button>
      </div>
    </div>
  );
};
