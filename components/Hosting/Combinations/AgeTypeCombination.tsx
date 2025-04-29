// src/components/hosting/AgeTypeCombination.tsx
"use client";

import { Plus, Pencil, Trash2 } from "lucide-react";
import Button from "@/components/Button";
import {
  CombinationStep,
  useAgeTypeCombination,
} from "@/hooks/useAgeTypeCombination";
import AgeTypeCombinationForm from "./AgeTypeCombinationForm";
import RoomTypeSelectionForm from "./RoomTypeSelectionForm";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";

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
          hostingId={hostingId}
          ageTypes={ageTypes || []}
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
          hostingId={hostingId}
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
              {combinations.map((combination: any) => (
                <div key={combination.id} className="p-4 border rounded-md">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-lg mb-2">
                      {combination.name}
                    </h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => editCombination(combination.id)}
                        className="p-1 text-blue-600 hover:text-blue-800"
                        title="Modifier cette combinaison"
                      >
                        <Pencil className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => deleteCombination(combination.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                        title="Supprimer cette combinaison"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <div>
                      <h4 className="font-medium text-sm text-gray-600">
                        Types d'âge:
                      </h4>
                      <ul className="list-disc pl-5 mt-1">
                        {combination.ageTypes.map((item: any) => {
                          const iconClass =
                            item.ageType.iconClass || "fa-solid fa-child";
                          return (
                            <li
                              key={item.ageTypeId}
                              className="text-sm flex items-center gap-2"
                            >
                              <FontAwesomeIcon
                                icon={iconMapping[iconClass]}
                                className="text-gray-700"
                              />
                              <span>
                                {item.ageType.label} ({item.count})
                                {item.ageType.outsideParentRoom && (
                                  <span className="ml-2 text-orange-600">
                                    En dehors de la chambre des parents
                                  </span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-gray-600">
                        Chambres compatibles:
                      </h4>
                      <ul className="list-disc pl-5 mt-1">
                        {combination.roomTypes.map((item: any) => (
                          <li key={item.roomTypeId} className="text-sm">
                            {item.roomType.name}
                          </li>
                        ))}
                      </ul>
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
