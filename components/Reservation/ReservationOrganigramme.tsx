"use client";

import { useState, useCallback, useMemo } from "react";
import BlockTitle from "@/components/BlockTitle";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { OrganigrammeFilterBar } from "./OrganigrammeFilterBar";
import { ExpandedFlightContent } from "./ExpandedFlightContent";
import { Modal } from "@/components/ui/Modal";
import { useReservationOrganigramme } from "@/hooks/useReservationOrganigramme";
import { useTripItemsPrices } from "@/hooks/useTripItemsPrices";
import { TripDataFromServer } from "@/lib/trip/helpers";
import { OrganigrammeItem } from "@/types/trip";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";
import { LinkedTransfer } from "@/types/reservation/flightSearch";
import { Eye, Map } from "lucide-react";
import { getEditUrl } from "@/components/shared/OrganigrammeTable/utils";
import Link from "next/link";

interface ReservationOrganigrammeProps {
  tripData: TripDataFromServer | null | undefined;
  passengers?: PassengerInfo[];
  selections?: ReservationSelections;
  onSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
}

export const ReservationOrganigramme = ({
  tripData,
  passengers = [],
  selections,
  onSelectionChange,
}: ReservationOrganigrammeProps) => {
  const {
    items,
    activeFilter,
    handleFilterChange,
    expandedGroups,
    toggleGroupExpansion,
  } = useReservationOrganigramme(tripData);

  const { getPricesForItem, isLoading: isLoadingPrices } = useTripItemsPrices({
    tripData,
  });

  // Modal state
  const [selectedItem, setSelectedItem] = useState<OrganigrammeItem | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Handle item click - only for transport/transfert items with prices
  const handleItemClick = useCallback(
    (item: OrganigrammeItem) => {
      if (item.section !== "transport" && item.section !== "transfert") {
        return;
      }

      const itemId = item.flightId || item.transfertId || "";
      const prices = getPricesForItem(itemId);

      if (prices.length === 0) {
        return;
      }

      setSelectedItem(item);
      setIsModalOpen(true);
    },
    [getPricesForItem]
  );

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedItem(null);
  }, []);

  // Get selection for an item
  const getSelectionForItem = useCallback(
    (item: OrganigrammeItem): FlightPassengerSelection | undefined => {
      if (!selections) return undefined;

      const direction = item.direction?.aller ? "aller" : "retour";
      const flightId = item.flightId || item.transfertId || item.id || "";

      if (item.section === "transfert") {
        return selections.transfers.find(
          (t) => t.flightId === flightId && t.direction === direction
        );
      }

      return selections.flights.find(
        (f) => f.flightId === flightId && f.direction === direction
      );
    },
    [selections]
  );

  // Get passengers assigned to other items of same type (flights or transfers)
  const getPassengersAssignedToOtherItems = useCallback(
    (
      currentItemId: string,
      direction: "aller" | "retour",
      itemType: "transport" | "transfert"
    ): Set<string> => {
      const assigned = new Set<string>();
      if (!selections) return assigned;

      // Choisir la bonne liste selon le type d'item
      const selectionsList =
        itemType === "transport" ? selections.flights : selections.transfers;
      selectionsList
        .filter(
          (s) => s.direction === direction && s.flightId !== currentItemId
        )
        .forEach((selection) => {
          selection.assignments.forEach((a) => {
            assigned.add(`${a.passengerType}-${a.passengerIndex}`);
          });
        });

      return assigned;
    },
    [selections]
  );

  // Handle confirm all selections
  const handleConfirmAll = useCallback(
    (
      flightSelection: FlightPassengerSelection | null,
      transferSelections: FlightPassengerSelection[]
    ) => {
      if (!onSelectionChange) return;

      if (flightSelection) {
        onSelectionChange(flightSelection, "flight");
      }

      transferSelections.forEach((transferSelection) => {
        onSelectionChange(transferSelection, "transfer");
      });

      handleCloseModal();
    },
    [onSelectionChange, handleCloseModal]
  );

  // Get linked transfers for selected item
  const linkedTransfersForModal = useMemo((): LinkedTransfer[] => {
    if (!selectedItem || selectedItem.section !== "transfert") return [];

    const tripFlight = tripData?.flights?.find(
      (f) => f.flightId === selectedItem.flightId
    );
    if (!tripFlight?.linkedTransfers) return [];

    return tripFlight.linkedTransfers.map((transfer) => {
      const transferPrices = getPricesForItem(transfer.transfertId);
      // Determine direction from the formatted direction object
      const directionValue = transfer.direction?.aller
        ? "ALLER"
        : transfer.direction?.retour
        ? "RETOUR"
        : "ALLER";

      return {
        id: transfer.id || transfer.dbId,
        transfertId: transfer.transfertId,
        direction: directionValue as "ALLER" | "RETOUR",
        departureCity: transfer.departureCity || "",
        arrivalCity: transfer.arrivalCity || "",
        departureDate: new Date(transfer.departureDate || ""),
        departureTime: transfer.flight?.departureTime || "",
        arrivalDate: transfer.arrivalDate
          ? new Date(transfer.arrivalDate)
          : null,
        arrivalTime: transfer.flight?.arrivalTime || null,
        transportCompany: transfer.flight?.transportCompany || "",
        transportNumber: transfer.transportNumber || null,
        driverName: transfer.flight?.driverName || null,
        driverPhone: transfer.flight?.driverPhone || null,
        availableSeats: 0,
        prices: transferPrices,
      };
    });
  }, [selectedItem, tripData?.flights, getPricesForItem]);

  // Prepare modal data
  // Pour les prix: utiliser transfertId (Flight ID) pour les transferts, flightId pour les vols
  const selectedItemPrices = selectedItem
    ? getPricesForItem(
        selectedItem.section === "transfert"
          ? selectedItem.transfertId || ""
          : selectedItem.flightId || ""
      )
    : [];

  const selectedItemDirection = selectedItem?.direction?.aller
    ? "aller"
    : "retour";

  // Pour l'identification: utiliser transfertId (Flight ID) pour les transferts, flightId pour les vols
  const selectedItemId = selectedItem
    ? selectedItem.section === "transfert"
      ? selectedItem.transfertId || selectedItem.id || selectedItem.dbId || ""
      : selectedItem.flightId || ""
    : "";

  const currentSelection = selectedItem
    ? getSelectionForItem(selectedItem)
    : undefined;

  // Compute existing transfer selections for linked transfers
  const existingTransferSelections = useMemo((): Record<
    string,
    FlightPassengerSelection
  > => {
    if (!selections || !linkedTransfersForModal) return {};

    const result: Record<string, FlightPassengerSelection> = {};
    linkedTransfersForModal.forEach((transfer) => {
      const direction = transfer.direction === "ALLER" ? "aller" : "retour";
      const existing = selections.transfers.find(
        (t) => t.flightId === transfer.id && t.direction === direction
      );
      if (existing) {
        result[transfer.id] = existing;
      }
    });
    return result;
  }, [selections, linkedTransfersForModal]);

  const passengersAssignedToOtherItems = selectedItem
    ? getPassengersAssignedToOtherItems(
        selectedItemId,
        selectedItemDirection,
        selectedItem.section as "transport" | "transfert"
      )
    : new Set<string>();

  // Modal title
  const modalTitle = selectedItem
    ? `${selectedItem.departureCity} → ${selectedItem.arrivalCity}`
    : "";

  return (
    <>
      <BlockTitle
        title="Voyage"
        icon={<Map className="w-5 h-5" />}
        color="#1B4965"
        defaultFolded={false}
      >
        <OrganigrammeFilterBar
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
        />
        <OrganigrammeTable
          items={items}
          onItemSelect={handleItemClick}
          expandedGroups={expandedGroups}
          onToggleExpansion={toggleGroupExpansion}
          renderRowActions={({ item }) => (
            <Link href={getEditUrl(item)} target="_blank">
              <Eye size={16} className="text-blue-600" />
            </Link>
          )}
          emptyMessage={
            isLoadingPrices
              ? "Chargement des prix..."
              : "Aucun élément dans ce voyage"
          }
        />
      </BlockTitle>

      {/* Pricing Modal */}
      {selectedItem && selectedItemPrices.length > 0 && (
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={modalTitle}
          classNames={{
            content: "max-w-6xl",
          }}
        >
          <ExpandedFlightContent
            flight={{
              flightId: selectedItemId,
              direction: selectedItemDirection,
              departureCity: (selectedItem.departureCity as string) || "",
              arrivalCity: (selectedItem.arrivalCity as string) || "",
              departureDate: (selectedItem.departureDate as string) || "",
            }}
            prices={selectedItemPrices}
            passengers={passengers}
            currentFlightSelection={currentSelection}
            passengersAssignedToOtherItems={passengersAssignedToOtherItems}
            linkedTransfers={linkedTransfersForModal}
            itemType={selectedItem.section as "transport" | "transfert"}
            existingTransferSelections={existingTransferSelections}
            onConfirmAll={handleConfirmAll}
            onClose={handleCloseModal}
          />
        </Modal>
      )}
    </>
  );
};
