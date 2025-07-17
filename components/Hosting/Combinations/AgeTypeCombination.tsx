// src/components/hosting/AgeTypeCombination.tsx
"use client";

import { Plus, Pencil, Trash2 } from "lucide-react";
import Button from "@/components/Button";
import {
  CombinationStep,
  useAgeTypeCombination,
} from "@/hooks/hosting/useAgeTypeCombination";
import AgeTypeCombinationForm from "./AgeTypeCombinationForm";
import RoomTypeSelectionForm from "./RoomTypeSelectionForm";
import Image from "next/image";
import { BaseCombinationWithDetails } from "@/types/ageTypeCombination";

type AgeTypeCombinationProps = {
  hostingId: string;
};

const AgeTypeCombination = ({ hostingId }: AgeTypeCombinationProps) => {
  const {
    // États
    currentStep,
    selectedAgeTypes,
    selectedAgeTypeDetails,
    selectedCounts,
    selectedRoomTypeIds,
    isLoading,

    // Données
    ageTypes,
    roomTypes,
    combinations,
    combinationName,
    setCombinationName,
    ageTypesError,
    roomTypesError,

    // Actions
    openAgeTypeSelectionForm,
    toggleAgeType,
    changeCount,
    submitAgeTypeSelection,
    toggleRoomType,
    submitCombination,
    editCombination,
    deleteCombination,
    goBack,
    cancelForm,
  } = useAgeTypeCombination(hostingId);

  if (ageTypesError) {
    return (
      <div className="p-4 bg-red-50 rounded-md">
        <p className="text-red-600">
          Erreur lors du chargement des types d'âge.
        </p>
      </div>
    );
  }

  if (roomTypesError) {
    return (
      <div className="p-4 bg-red-50 rounded-md">
        <p className="text-red-600">
          Erreur lors du chargement des types de chambres.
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
      <div className="flex justify-between items-center gap-2">
        <h2 className="text-[2.5rem] font-bold">Combinaisons</h2>
        {currentStep === CombinationStep.LIST && (
          <Button
            type="button"
            variant="primary"
            className="text-white"
            onClick={openAgeTypeSelectionForm}
            disabled={isLoading}
          >
            <Plus className="w-4 h-4 mr-2" />
            Créer une combinaison
          </Button>
        )}
      </div>

      {currentStep === CombinationStep.AGE_TYPE_SELECTION && (
        <AgeTypeCombinationForm
          ageTypes={ageTypes || []}
          combinationName={combinationName}
          setCombinationName={setCombinationName}
          selectedAgeTypes={selectedAgeTypes}
          selectedCounts={selectedCounts}
          onToggle={toggleAgeType}
          onCountChange={changeCount}
          onSubmit={submitAgeTypeSelection}
          onCancel={cancelForm}
          isLoading={isLoading}
        />
      )}

      {currentStep === CombinationStep.ROOM_TYPE_SELECTION && (
        <RoomTypeSelectionForm
          roomTypes={roomTypes || []}
          selectedAgeTypes={selectedAgeTypeDetails}
          selectedCounts={selectedCounts}
          onToggle={toggleRoomType}
          selectedRoomTypeIds={selectedRoomTypeIds}
          onSubmit={submitCombination}
          onBack={goBack}
          isLoading={isLoading}
        />
      )}

      {currentStep === CombinationStep.LIST && (
        <>
          {!combinations || combinations.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-500">
                Aucune combinaison créée pour cet hébergement.
              </p>
              <p className="text-gray-500 mt-2">
                Cliquez sur "Créer une combinaison" pour commencer.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {combinations.map((combination: BaseCombinationWithDetails) => (
                <div key={combination.id} className="p-3 border rounded-md">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-lg">
                      {combination.name}
                    </h3>
                    <div className="flex space-x-1">
                      <Button
                        variant="transparent"
                        onClick={() => editCombination(combination.id)}
                        className="p-1 text-blue-600 hover:text-blue-800"
                        title="Modifier cette combinaison"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="transparent"
                        onClick={() => deleteCombination(combination.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                        title="Supprimer cette combinaison"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1 text-base">
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-gray-600">Types:</span>{" "}
                      {combination.ageTypes.map((item, idx: number) => {
                        const iconPath =
                          item.ageType.iconPath || "/svgs/icons/child.svg";
                        return (
                          <span
                            key={item.ageTypeId}
                            className="inline-flex items-center"
                          >
                            {idx > 0 && ", "}
                            <Image
                              src={iconPath}
                              alt="Icône du type d'âge"
                              width={12}
                              height={12}
                              className="text-gray-700 mr-1"
                            />
                            {item.ageType.label} ({item.count})
                            {item.ageType.outsideParentRoom && (
                              <span className="text-orange-600">*</span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-gray-600">
                        Chambres:
                      </span>{" "}
                      {combination.roomTypes.map((item, idx: number) => (
                        <span key={item.roomTypeId}>
                          {idx > 0 && ", "}
                          {item.roomType.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AgeTypeCombination;
