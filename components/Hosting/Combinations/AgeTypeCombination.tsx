// src/components/hosting/AgeTypeCombination.tsx
"use client";

import { Plus } from "lucide-react";
import Button from "@/components/Button";
import { useAgeTypeCombination } from "@/hooks/useAgeTypeCombination";
import AgeTypeSelectionForm from "./AgeTypeCombinationForm";

type Props = { hostingId: string };

export default function AgeTypeCombination({ hostingId }: Props) {
  const {
    ageTypes,
    error,
    isLoading,
    showForm,
    openForm,
    cancelForm,
    toggleAgeType,
    changeCount,
    submitSelection,
    selectedAgeTypes,
    selectedCounts,
  } = useAgeTypeCombination(hostingId);

  if (error) {
    return (
      <div className="p-4 bg-red-50 rounded-md">
        <p className="text-red-600">
          Erreur lors du chargement des types d'âge.
        </p>
      </div>
    );
  }

  if (!hostingId) {
    return (
      <div className="text-center py-8">
        Veuillez enregistrer un hébergement avant de pouvoir créer des
        combinaisons.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <h2 className="text-[2.5rem] font-bold">Combinaisons</h2>
        <Button onClick={openForm} disabled={isLoading}>
          <Plus className="w-4 h-4 mr-2" />
          Créer une combinaison
        </Button>
      </div>

      {showForm ? (
        <AgeTypeSelectionForm
          hostingId={hostingId}
          ageTypes={ageTypes}
          isLoading={isLoading}
          selectedAgeTypes={selectedAgeTypes}
          selectedCounts={selectedCounts}
          onToggle={toggleAgeType}
          onCountChange={changeCount}
          onSubmit={submitSelection}
          onCancel={cancelForm}
        />
      ) : (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-500">
            Aucune combinaison créée pour cet hébergement.
          </p>
          <p className="text-gray-500 mt-2">
            Cliquez sur "Créer une combinaison" pour commencer.
          </p>
        </div>
      )}
    </div>
  );
}
