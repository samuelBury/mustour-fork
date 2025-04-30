"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";
import Button from "@/components/Button";

interface CombinationListProps {
  combinations: any[];
  selectedCombinationId: string | null;
  isLoading: boolean;
  onSelect: (combinationId: string) => void;
}

export default function CombinationList({
  combinations,
  selectedCombinationId,
  isLoading,
  onSelect,
}: CombinationListProps) {
  if (isLoading) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500">Chargement des combinaisons...</p>
      </div>
    );
  }

  if (!combinations || combinations.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500">
          Aucune combinaison disponible pour ce type de chambre.
        </p>
        <p className="text-gray-500 text-sm mt-2">
          Créez des combinaisons dans la section "Combinaisons" pour pouvoir
          définir des tarifs.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <h3 className="font-medium text-gray-800">
        Sélectionnez une combinaison pour définir ses tarifs:
      </h3>
      <div className="grid grid-cols-1 gap-2">
        {combinations.map((combination) => (
          <div
            key={combination.id}
            className={`border rounded-md p-3 ${
              selectedCombinationId === combination.id
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:border-blue-300"
            }`}
          >
            <Button
              variant="transparent"
              className="w-full text-left"
              onClick={() => onSelect(combination.id)}
            >
              <div className="flex flex-col w-full">
                <span className="font-medium">{combination.name}</span>
                <div className="flex flex-wrap mt-1 text-sm text-gray-600">
                  {combination.ageTypes.map((item: any, idx: number) => {
                    const iconClass =
                      item.ageType.iconClass || "fa-solid fa-child";
                    return (
                      <span
                        key={item.ageTypeId}
                        className="mr-3 flex items-center"
                      >
                        <FontAwesomeIcon
                          icon={iconMapping[iconClass]}
                          className="text-gray-700 w-3 h-3 mr-1"
                        />
                        {item.ageType.label} ({item.count})
                      </span>
                    );
                  })}
                </div>
              </div>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
