import { MultiLegSearchState } from "./types";
import { LegResultsTable } from "./LegResultsTable";
import { AlertCircle } from "lucide-react";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
} from "@/types/reservation/passengerSelection";

interface LegDefinition {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  direction: "aller" | "retour";
  label: string;
}

interface FlightSearchFormResultsProps {
  state: MultiLegSearchState;
  currentLegDefinition: LegDefinition | null;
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

export const FlightSearchFormResults = ({
  state,
  currentLegDefinition,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
  passengers,
  passengerSelections,
  onPassengerSelectionChange,
}: FlightSearchFormResultsProps) => {
  const currentResults = state.legResults[state.currentLegIndex] || [];
  const hasSearched = state.legResults.length > 0;

  if (!hasSearched && !state.isSearching) {
    return null;
  }

  return (
    <div className="mt-8 border-t pt-6">
      {/* Error message */}
      {state.error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {/* Current leg results */}
      {currentLegDefinition && (
        <LegResultsTable
          legDefinition={currentLegDefinition}
          results={currentResults}
          isSearching={state.isSearching}
          currentLegIndex={state.currentLegIndex}
          totalLegs={state.totalLegs}
          onNext={onNext}
          onPrevious={onPrevious}
          hasNext={hasNext}
          hasPrevious={hasPrevious}
          passengers={passengers}
          passengerSelections={passengerSelections}
          onPassengerSelectionChange={onPassengerSelectionChange}
        />
      )}
    </div>
  );
};
