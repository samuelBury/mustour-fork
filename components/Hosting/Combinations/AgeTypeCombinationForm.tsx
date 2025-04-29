// src/components/hosting/AgeTypeSelectionForm.tsx
"use client";

import { AgeTypeBasic } from "@/types/hosting-age-types";
import Button from "@/components/Button";

type Props = {
  hostingId: string;
  ageTypes: AgeTypeBasic[];
  isLoading: boolean;
  selectedAgeTypes: string[];
  selectedCounts: Record<string, number>;
  onToggle: (id: string) => void;
  onCountChange: (id: string, count: number) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export default function AgeTypeSelectionForm({
  ageTypes,
  isLoading,
  selectedAgeTypes,
  selectedCounts,
  onToggle,
  onCountChange,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Sélectionner les types d'âge</h2>
      <p className="text-gray-600 mb-2">
        Vous pouvez sélectionner plusieurs types d'âge pour cette combinaison.
      </p>

      {ageTypes.length === 0 ? (
        <div className="p-4 bg-gray-50 rounded-md">
          <p className="text-gray-600">
            Aucun type d'âge n'est disponible pour cet hébergement.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ageTypes.map((at) => {
            const isSel = selectedAgeTypes.includes(at.id);
            return (
              <div
                key={at.id}
                className={`p-4 border rounded-md cursor-pointer ${
                  isSel ? "border-blue-500 bg-blue-50" : "border-gray-200"
                }`}
                onClick={() => onToggle(at.id)}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isSel}
                    onChange={() => onToggle(at.id)}
                    className="h-4 w-4"
                  />
                  <span className="font-medium">{at.label}</span>
                  {isSel && (
                    <div className="ml-auto flex items-center">
                      <button
                        type="button"
                        className="px-2 py-1 text-sm bg-gray-200 rounded-l-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCountChange(
                            at.id,
                            (selectedCounts[at.id] || 1) - 1
                          );
                        }}
                      >
                        -
                      </button>
                      <span className="px-3 py-1 bg-white border-t border-b">
                        {selectedCounts[at.id] || 1}
                      </span>
                      <button
                        type="button"
                        className="px-2 py-1 text-sm bg-gray-200 rounded-r-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCountChange(
                            at.id,
                            (selectedCounts[at.id] || 1) + 1
                          );
                        }}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {at.minAge} - {at.maxAge} ans
                  {at.outsideParentRoom && (
                    <span className="ml-2 text-orange-600 font-medium">
                      En dehors de la chambre des parents
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedAgeTypes.length > 0 && (
        <div className="mt-4 p-4 bg-blue-50 rounded-md">
          <h3 className="font-medium text-blue-700 mb-2">
            Types d'âge sélectionnés :
          </h3>
          <ul className="list-disc pl-5 text-blue-700">
            {selectedAgeTypes.map((id) => {
              const at = ageTypes.find((x) => x.id === id)!;
              return (
                <li key={id} className="mb-1">
                  {at.label} ({selectedCounts[id]})
                  {at.outsideParentRoom && (
                    <span className="ml-2 text-orange-600">
                      En dehors de la chambre des parents
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex justify-end gap-3 mt-4">
        <Button variant="outline" onClick={onCancel} disabled={isLoading}>
          Annuler
        </Button>
        <Button
          onClick={onSubmit}
          disabled={selectedAgeTypes.length === 0 || isLoading}
        >
          Continuer
        </Button>
      </div>
    </div>
  );
}
