"use client";

import { useState, useCallback } from "react";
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
    closeAllGroups,
    reorderTransfersForFlight,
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

  // Handle confirm selection
  const handleConfirm = useCallback(
    (selection: FlightPassengerSelection | null) => {
      if (!onSelectionChange || !selection || !selectedItem) return;

      // Fermer tous les dropdowns
      closeAllGroups();
      console.log("closeAllGroups", selectedItem);
      // Réordonner les transferts si c'est un vol
      if (selectedItem.section === "transport") {
        reorderTransfersForFlight(selection.flightId, selection.direction);
      }

      const type = selectedItem.section === "transfert" ? "transfer" : "flight";
      onSelectionChange(selection, type);
      handleCloseModal();
    },
    [
      onSelectionChange,
      selectedItem,
      handleCloseModal,
      closeAllGroups,
      reorderTransfersForFlight,
    ]
  );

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
            onConfirm={handleConfirm}
            onClose={handleCloseModal}
          />
        </Modal>
      )}
    </>
  );
};
