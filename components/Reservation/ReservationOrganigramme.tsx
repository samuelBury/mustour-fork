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
  PassengerDateFilter,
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
  passengerDateFilter?: PassengerDateFilter;
}

export const ReservationOrganigramme = ({
  tripData,
  passengers = [],
  selections,
  onSelectionChange,
  passengerDateFilter,
}: ReservationOrganigrammeProps) => {
  // ========================================
  // Données de l'organigramme
  // ========================================

  /**
   * Hook qui gère l'affichage et le filtrage des items du voyage
   * (vols, transferts, hébergements du tripData)
   */
  const {
    items,
    activeFilter,
    handleFilterChange,
    expandedGroups,
    toggleGroupExpansion,
    closeAllGroups,
    reorderTransfersForFlight,
  } = useReservationOrganigramme(tripData, passengerDateFilter);

  /**
   * Hook qui récupère les prix pour chaque vol/transfert du voyage
   * Note: Différent de LegResultsTable qui a les prices directement
   */
  const { getPricesForItem, isLoading: isLoadingPrices } = useTripItemsPrices({
    tripData,
  });

  // ========================================
  // État de la modal
  // ========================================

  /** Item (vol/transfert) actuellement sélectionné */
  const [selectedItem, setSelectedItem] = useState<OrganigrammeItem | null>(
    null
  );

  /** État d'ouverture de la modal */
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ========================================
  // Handler: Clic sur un item
  // ========================================

  /**
   * Appelé quand l'utilisateur clique sur un vol/transfert
   *
   * Vérifie:
   * - Que c'est bien un transport ou transfert (pas hébergement)
   * - Que l'item a des prix disponibles
   */
  const handleItemClick = useCallback(
    (item: OrganigrammeItem) => {
      // Ignorer les items qui ne sont pas transport/transfert
      if (item.section !== "transport" && item.section !== "transfert") {
        return;
      }

      // Récupérer l'ID et les prix
      const itemId = item.flightId || item.transfertId || "";
      const prices = getPricesForItem(itemId);

      // Ne rien faire s'il n'y a pas de prix
      if (prices.length === 0) {
        return;
      }

      // Ouvrir la modal
      setSelectedItem(item);
      setIsModalOpen(true);
    },
    [getPricesForItem]
  );

  // ========================================
  // Handler: Fermeture de la modal
  // ========================================

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedItem(null);
  }, []);

  // ========================================
  // Récupérer la sélection actuelle pour un item
  // ========================================

  /**
   * Retrouve la sélection existante pour un vol/transfert donné
   *
   * Permet de pré-cocher les passagers si l'utilisateur modifie
   * une sélection existante
   */
  const getSelectionForItem = useCallback(
    (item: OrganigrammeItem): FlightPassengerSelection | undefined => {
      if (!selections) return undefined;

      // Déterminer la direction depuis l'item
      const direction = item.direction?.aller ? "aller" : "retour";
      const flightId = item.flightId || item.transfertId || item.id || "";

      // Chercher dans la bonne liste (flights ou transfers)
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

  // ========================================
  // Calculer les passagers déjà assignés ailleurs
  // ========================================

  /**
   * Retourne un Set des passagers déjà assignés à d'autres vols/transferts
   * dans la même direction
   *
   * Empêche qu'un passager soit sur 2 vols en même temps
   * Format: "adult-0", "child-1" (type-index)
   */
  const getPassengersAssignedToOtherItems = useCallback(
    (
      currentItemId: string,
      direction: "aller" | "retour",
      itemType: "transport" | "transfert"
    ): Set<string> => {
      const assigned = new Set<string>();
      if (!selections) return assigned;

      // Choisir flights ou transfers selon le type
      const selectionsList =
        itemType === "transport" ? selections.flights : selections.transfers;

      // Parcourir les sélections SAUF celle de l'item actuel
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

  // ========================================
  // Handler: Confirmation de la sélection
  // ========================================

  /**
   * Appelé quand l'utilisateur clique "Confirmer" dans la modal
   *
   * Actions:
   * 1. Ferme tous les groupes expandés
   * 2. Réordonne les transferts si c'est un vol (pour garder l'ordre chronologique)
   * 3. Envoie la sélection au parent
   * 4. Ferme la modal
   */
  const handleConfirm = useCallback(
    (selection: FlightPassengerSelection | null) => {
      if (!onSelectionChange || !selection || !selectedItem) return;

      // Fermer tous les dropdowns pour nettoyer l'UI
      closeAllGroups();

      // Si c'est un vol, réordonner les transferts associés
      // pour maintenir l'ordre chronologique dans l'organigramme
      if (selectedItem.section === "transport") {
        reorderTransfersForFlight(selection.flightId, selection.direction);
      }

      // Déterminer le type (flight ou transfer) et envoyer au parent
      const type = selectedItem.section === "transfert" ? "transfer" : "flight";
      onSelectionChange(selection, type);

      // Fermer la modal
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

  // ========================================
  // Préparation des données pour la modal
  // ========================================

  /**
   * Récupère les prix pour l'item sélectionné
   * Note: transfertId contient le Flight ID pour les transferts
   */
  const selectedItemPrices = selectedItem
    ? getPricesForItem(
        selectedItem.section === "transfert"
          ? selectedItem.transfertId || ""
          : selectedItem.flightId || ""
      )
    : [];

  /** Détermine la direction (aller/retour) depuis l'item */
  const selectedItemDirection = selectedItem?.direction?.aller
    ? "aller"
    : "retour";

  /** Extrait l'ID du vol/transfert pour identifier la sélection */
  const selectedItemId = selectedItem
    ? selectedItem.section === "transfert"
      ? selectedItem.transfertId || selectedItem.id || selectedItem.dbId || ""
      : selectedItem.flightId || ""
    : "";

  /** Récupère la sélection existante si l'utilisateur modifie */
  const currentSelection = selectedItem
    ? getSelectionForItem(selectedItem)
    : undefined;

  /** Calcule les passagers déjà assignés ailleurs (pour les griser) */
  const passengersAssignedToOtherItems = selectedItem
    ? getPassengersAssignedToOtherItems(
        selectedItemId,
        selectedItemDirection,
        selectedItem.section as "transport" | "transfert"
      )
    : new Set<string>();

  /** Titre de la modal */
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
