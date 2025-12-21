import { useMemo } from "react";
import { OrganigrammeTable } from "@/components/shared/OrganigrammeTable/OrganigrammeTable";
import { convertSearchResultsToOrganigramme } from "@/components/Reservation/flightSearchResultsUtils";
import { FlightSearchResult } from "@/types/reservation/flightSearch";
import { OrganigrammeItem } from "@/types/trip";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { getItemType } from "@/components/shared/OrganigrammeTable/utils";
import Button from "@/components/Button";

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
}: LegResultsTableProps) => {
  const items: OrganigrammeItem[] = useMemo(() => {
    const converted = convertSearchResultsToOrganigramme(
      results,
      legDefinition.direction,
      0
    );
    return converted.map((c) => c.item);
  }, [results, legDefinition.direction]);

  // Ouvrir tous les groupes par défaut pour afficher tous les vols
  const expandedGroups = useMemo(() => {
    const groups: Record<string, boolean> = {};
    items.forEach((item) => {
      const type = getItemType(item);
      groups[type] = true;
    });
    return groups;
  }, [items]);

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

  return (
    <div>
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

      {/* Navigation entre les étapes */}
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

      <div className="border rounded-lg overflow-hidden">
        <OrganigrammeTable
          items={items}
          renderRowActions={({ item }) => <></>}
          expandedGroups={expandedGroups}
          emptyMessage="Aucun vol trouvé"
        />
      </div>
    </div>
  );
};
