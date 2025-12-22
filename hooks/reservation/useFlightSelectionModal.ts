import { useState, useCallback, useMemo } from "react";
import {
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";

/**
 * Paramètres du hook useFlightSelectionModal
 *
 * Ce hook gère toute la logique de sélection de passagers pour un vol/transfert
 * incluant l'état de la modal, les handlers, et la validation des passagers.
 */
interface UseFlightSelectionModalParams<T> {
  /** Liste des items disponibles (vols ou transferts) */
  items: T[];

  /** Fonction pour retrouver un item par son ID cliqué */
  findItemById: (items: T[], id: string) => T | undefined;

  /** Fonction pour vérifier si l'item a des prix valides */
  hasValidPrices: (item: T) => boolean;

  /** Fonction pour extraire l'ID du vol/transfert depuis l'item */
  getItemId: (item: T) => string;

  /** Direction du voyage (aller ou retour) */
  direction: "aller" | "retour";

  /** Sélections de passagers déjà effectuées (global) */
  passengerSelections?: ReservationSelections;

  /** Callback appelé quand l'utilisateur confirme une sélection */
  onSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;

  /** Type de sélection: vol ou transfert */
  selectionType: "flight" | "transfer";
}

/**
 * Hook personnalisé pour gérer la modal de sélection des passagers
 *
 * Encapsule toute la logique de:
 * - Ouverture/fermeture de la modal
 * - Sélection d'un vol/transfert
 * - Calcul des passagers déjà assignés (pour éviter les doublons)
 * - Récupération d'une sélection existante
 * - Confirmation de la sélection
 *
 * Réutilisable dans LegResultsTable et ReservationOrganigramme
 */
export function useFlightSelectionModal<T>({
  items,
  findItemById,
  hasValidPrices,
  getItemId,
  direction,
  passengerSelections,
  onSelectionChange,
  selectionType,
}: UseFlightSelectionModalParams<T>) {
  // ========================================
  // État de la modal
  // ========================================

  /** Item actuellement sélectionné (null si modal fermée) */
  const [selectedItem, setSelectedItem] = useState<T | null>(null);

  /** État d'ouverture de la modal */
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ========================================
  // Handler: Clic sur un item (vol/transfert)
  // ========================================

  /**
   * Appelé quand l'utilisateur clique sur un vol/transfert dans le tableau
   *
   * Vérifie que l'item a des prix valides avant d'ouvrir la modal
   */
  const handleItemClick = useCallback(
    (clickedItemId: string) => {
      // Retrouver l'item complet depuis son ID
      const item = findItemById(items, clickedItemId);

      // Vérifier que l'item existe et a des prix
      if (!item || !hasValidPrices(item)) {
        return;
      }

      // Ouvrir la modal avec cet item
      setSelectedItem(item);
      setIsModalOpen(true);
    },
    [items, findItemById, hasValidPrices]
  );

  // ========================================
  // Handler: Fermeture de la modal
  // ========================================

  /**
   * Ferme la modal et réinitialise l'item sélectionné
   */
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedItem(null);
  }, []);

  // ========================================
  // Calcul: Passagers déjà assignés à d'autres items
  // ========================================

  /**
   * Retourne un Set des passagers déjà assignés à d'autres vols/transferts
   * dans la même direction (pour éviter qu'un passager soit sur 2 vols)
   *
   * Format des clés: "adult-0", "child-1", "baby-0" (type-index)
   */
  const passengersAssignedToOtherItems = useMemo(() => {
    if (!selectedItem || !passengerSelections) {
      return new Set<string>();
    }

    // ID du vol/transfert actuellement sélectionné
    const currentItemId = getItemId(selectedItem);

    // Liste des sélections à vérifier (flights ou transfers)
    const selectionsList =
      selectionType === "flight"
        ? passengerSelections.flights
        : passengerSelections.transfers;

    // Parcourir toutes les sélections SAUF celle de l'item actuel
    const assigned = new Set<string>();
    selectionsList
      .filter(
        (s) => s.direction === direction && s.flightId !== currentItemId
      )
      .forEach((selection) => {
        // Pour chaque sélection, ajouter ses passagers au Set
        selection.assignments.forEach((assignment) => {
          assigned.add(
            `${assignment.passengerType}-${assignment.passengerIndex}`
          );
        });
      });

    return assigned;
  }, [
    selectedItem,
    passengerSelections,
    getItemId,
    direction,
    selectionType,
  ]);

  // ========================================
  // Récupération: Sélection actuelle pour l'item
  // ========================================

  /**
   * Retrouve la sélection existante pour le vol/transfert actuellement ouvert
   *
   * Permet de pré-cocher les passagers déjà assignés si l'utilisateur
   * modifie une sélection existante
   */
  const currentSelection = useMemo(() => {
    if (!selectedItem || !passengerSelections) {
      return undefined;
    }

    const currentItemId = getItemId(selectedItem);

    const selectionsList =
      selectionType === "flight"
        ? passengerSelections.flights
        : passengerSelections.transfers;

    return selectionsList.find(
      (s) => s.flightId === currentItemId && s.direction === direction
    );
  }, [selectedItem, passengerSelections, getItemId, direction, selectionType]);

  // ========================================
  // Handler: Confirmation de la sélection
  // ========================================

  /**
   * Appelé quand l'utilisateur clique "Confirmer" dans la modal
   *
   * Envoie la sélection au parent et ferme la modal
   */
  const handleConfirm = useCallback(
    (selection: FlightPassengerSelection | null) => {
      if (selection && onSelectionChange) {
        onSelectionChange(selection, selectionType);
      }
      handleCloseModal();
    },
    [onSelectionChange, selectionType, handleCloseModal]
  );

  // ========================================
  // Valeurs retournées par le hook
  // ========================================

  return {
    /** Item actuellement sélectionné (pour affichage dans la modal) */
    selectedItem,

    /** État d'ouverture de la modal */
    isModalOpen,

    /** Handler à appeler au clic sur un item */
    handleItemClick,

    /** Handler pour fermer la modal */
    handleCloseModal,

    /** Handler pour confirmer la sélection */
    handleConfirm,

    /** Set des passagers déjà assignés ailleurs */
    passengersAssignedToOtherItems,

    /** Sélection existante pour cet item (si modification) */
    currentSelection,
  };
}
