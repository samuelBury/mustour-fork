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
  linkedTransfers: LinkedTransfer[];
  itemType: "transport" | "transfert";
  existingTransferSelections?: Record<string, FlightPassengerSelection>;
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
  passengersAssignedToOtherItems,
  flightSnapshot,
  linkedTransfers,
  itemType,
  existingTransferSelections,
  onConfirmAll,
  onClose,
}: ExpandedFlightContentProps) => {
  // État pour la sélection du vol (inclut notes)
  const [pendingFlightSelection, setPendingFlightSelection] =
    useState<PendingSelection | null>(() =>
      currentFlightSelection
        ? {
            assignments: currentFlightSelection.assignments,
            totalPrice: currentFlightSelection.totalPrice,
            notes: currentFlightSelection.notes,
          }
        : null
    );

  // État pour les sélections des transferts (inclut notes)
  const [pendingTransferSelections, setPendingTransferSelections] = useState<
    Record<string, PendingSelection>
  >(() => {
    const initial: Record<string, PendingSelection> = {};
    if (existingTransferSelections) {
      Object.entries(existingTransferSelections).forEach(([id, selection]) => {
        initial[id] = {
          assignments: selection.assignments,
          totalPrice: selection.totalPrice,
          notes: selection.notes,
        };
      });
    }
    return initial;
  });

  // Filtrer les transferts avec prix
  const linkedTransfersWithPrices = linkedTransfers.filter(
    (transfer) => transfer.prices && transfer.prices.length > 0
  );

  // Gérer les changements d'assignation du vol (préserve les notes)
  const handleFlightAssignmentsChange = useCallback(
    (assignments: PassengerSeatAssignment[], totalPrice: number) => {
      setPendingFlightSelection((prev) => ({
        assignments,
        totalPrice,
        notes: prev?.notes ?? currentFlightSelection?.notes,
      }));
    },
    [currentFlightSelection?.notes]
  );

  // Gérer les changements de notes du vol
  const handleNotesChange = useCallback(
    (notes: string) => {
      setPendingFlightSelection((prev) => {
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
    // Créer la sélection principale (vol ou transfert selon itemType)
    const mainSelection: FlightPassengerSelection | null =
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
            notes: pendingFlightSelection.notes || undefined,
          }
        : null;

    // Créer les sélections des transferts liés
    const linkedTransferSelections: FlightPassengerSelection[] = [];
    linkedTransfersWithPrices.forEach((transfer) => {
      const pending = pendingTransferSelections[transfer.id];
      if (pending && pending.assignments.length > 0) {
        const transferDirection = normalizeDirection(transfer.direction);
        linkedTransferSelections.push({
          flightId: transfer.transfertId,
          direction: transferDirection,
          assignments: pending.assignments,
          totalPrice: pending.totalPrice,
          departureCity: transfer.departureCity,
          arrivalCity: transfer.arrivalCity,
          departureDate: new Date(transfer.departureDate).toISOString(),
          notes: pending.notes || undefined,
        });
      }
    });

    // Router selon le type d'item
    if (itemType === "transfert") {
      // L'item principal est un transfert
      const allTransferSelections = mainSelection
        ? [mainSelection, ...linkedTransferSelections]
        : linkedTransferSelections;
      onConfirmAll(null, allTransferSelections);
    } else {
      // L'item principal est un vol
      onConfirmAll(mainSelection, linkedTransferSelections);
    }

    onClose();
  }, [
    pendingFlightSelection,
    pendingTransferSelections,
    linkedTransfersWithPrices,
    flight,
    flightSnapshot,
    itemType,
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
        passengersAssignedToOtherItems={passengersAssignedToOtherItems}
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
          notes={
            pendingFlightSelection?.notes ?? currentFlightSelection?.notes ?? ""
          }
          passengers={passengers}
          onChange={handleNotesChange}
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
