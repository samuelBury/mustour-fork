import { useMemo } from "react";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import {
  convertSearchResultsToOrganigramme,
  FlightItemWithMeta,
} from "@/components/Reservation/flightSearchResultsUtils";
import { FlightSearchResult } from "@/types/reservation/flightSearch";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/Button";
import { Modal } from "@/components/ui/Modal";
import { ExpandedFlightContent } from "@/components/Reservation/ExpandedFlightContent";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";
import { useFlightSelectionModal } from "@/hooks/reservation/useFlightSelectionModal";
import { createFlightContextFromMeta, getAllGroupsExpanded } from "./helpers";

interface LegDefinition {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  direction: "aller" | "retour";
  label: string;
}

interface LegResultsTableProps {
  legDefinition: LegDefinition;
  results: FlightSearchResult[];
  isSearching: boolean;
  currentLegIndex: number;
  totalLegs: number;
  onNext: () => void;
  onPrevious: () => void;
  hasNext: boolean;
  hasPrevious: boolean;
  passengers?: PassengerInfo[];
  passengerSelections?: ReservationSelections;
  onPassengerSelectionChange?: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
}

export const LegResultsTable = ({
  legDefinition,
  results,
  isSearching,
  currentLegIndex,
  totalLegs,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
  passengers,
  passengerSelections,
  onPassengerSelectionChange,
}: LegResultsTableProps) => {
  // ========================================
  // Transformation des données
  // ========================================

  /**
   * Convertit les résultats de recherche en format affichable
   * Garde FlightItemWithMeta pour accéder aux prices et originalFlight
   */
  const itemsWithMeta: FlightItemWithMeta[] = useMemo(() => {
    return convertSearchResultsToOrganigramme(
      results,
      legDefinition.direction,
      0
    );
  }, [results, legDefinition.direction]);

  /**
   * Extrait les items pour affichage dans OrganigrammeTable
   * Simple dérivation - pas besoin de useMemo
   */
  const items = itemsWithMeta.map((m) => m.item);

  /**
   * Configuration des groupes: tous ouverts par défaut
   * pour afficher tous les vols directement
   */
  const expandedGroups = getAllGroupsExpanded(items);

  // ========================================
  // Gestion de la modal de sélection
  // ========================================

  /**
   * Hook qui gère toute la logique de sélection des passagers:
   * - État de la modal (ouvert/fermé)
   * - Item sélectionné
   * - Passagers déjà assignés ailleurs
   * - Handlers de clic, fermeture, confirmation
   */
  const {
    selectedItem: selectedFlightMeta,
    isModalOpen,
    handleItemClick,
    handleCloseModal,
    handleConfirm,
    passengersAssignedToOtherItems: passengersAssignedToOtherFlights,
    currentSelection: currentFlightSelection,
  } = useFlightSelectionModal<FlightItemWithMeta>({
    items: itemsWithMeta,
    // Retrouver un item par son ID cliqué
    findItemById: (items, clickedId) =>
      items.find((m) => m.item.id === clickedId),
    // Vérifier qu'un item a des prix disponibles
    hasValidPrices: (item) => !!item.prices && item.prices.length > 0,
    // Extraire l'ID du vol depuis le FlightItemWithMeta
    getItemId: (item) => item.originalFlight?.id || "",
    direction: legDefinition.direction,
    passengerSelections,
    onSelectionChange: onPassengerSelectionChange,
    selectionType: "flight",
  });

  // ========================================
  // États de chargement et vide
  // ========================================

  if (isSearching) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
        <span className="ml-2 text-gray-600">Recherche en cours...</span>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>Aucun vol trouvé pour cette étape.</p>
        <p className="text-sm mt-1">
          Essayez de modifier vos critères de recherche.
        </p>
      </div>
    );
  }

  // ========================================
  // Rendu principal
  // ========================================

  return (
    <div>
      {/* En-tête avec l'étape et le nombre de résultats */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-medium text-gray-700">
          {legDefinition.label}: {legDefinition.departureCity} →{" "}
          {legDefinition.arrivalCity}
        </h3>
        <span className="text-sm text-gray-500">
          {results.length} vol{results.length > 1 ? "s" : ""} disponible
          {results.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Navigation entre les étapes (aller-retour ou multi-destination) */}
      {totalLegs > 1 && (
        <div className="flex justify-between items-center mb-4 p-3 bg-gray-50 rounded-lg">
          <Button
            variant="transparent"
            onClick={onPrevious}
            disabled={!hasPrevious}
            className="flex items-center gap-1 text-gray-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Précédent
          </Button>
          <span className="text-sm font-medium text-gray-600">
            Étape {currentLegIndex + 1} / {totalLegs}
          </span>
          <Button
            variant="transparent"
            onClick={onNext}
            disabled={!hasNext}
            className="flex items-center gap-1 text-gray-700 disabled:opacity-40"
          >
            Suivant
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Tableau des vols */}
      <div className="border rounded-lg overflow-hidden">
        <OrganigrammeTable
          items={items}
          onItemSelect={
            // Activer le clic SEULEMENT s'il y a des passagers
            passengers && passengers.length > 0
              ? (item) => handleItemClick(item.id)
              : undefined
          }
          renderRowActions={({ item }) => <></>}
          expandedGroups={expandedGroups}
          emptyMessage="Aucun vol trouvé"
        />
      </div>

      {/* Modal de sélection des passagers */}
      {selectedFlightMeta && selectedFlightMeta.prices && (
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={`${selectedFlightMeta.item.departureCity} → ${selectedFlightMeta.item.arrivalCity}`}
          classNames={{ content: "max-w-6xl" }}
        >
          <ExpandedFlightContent
            // Utiliser la fonction helper pour créer l'objet flight
            flight={createFlightContextFromMeta(
              selectedFlightMeta,
              legDefinition.direction
            )}
            prices={selectedFlightMeta.prices}
            passengers={passengers}
            currentFlightSelection={currentFlightSelection}
            passengersAssignedToOtherItems={passengersAssignedToOtherFlights}
            flightSnapshot={selectedFlightMeta.originalFlight}
            onConfirm={handleConfirm}
            onClose={handleCloseModal}
          />
        </Modal>
      )}
    </div>
  );
};
