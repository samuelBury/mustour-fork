// components/Hosting/PeriodMultiRoomPricing.tsx
"use client";

import {
  Bed,
  X,
  CheckSquare,
  Square,
  ArrowLeft,
  ArrowRight,
} from "lucide-react"; // Ajout des flèches
import Button from "@/components/Button";
import { Modal } from "@/components/ui/Modal";
import PricingForm from "@/components/Hosting/pricing/PricingForm";
import CombinationList from "@/components/Hosting/Combinations/CombinationList"; // Importer CombinationList
import {
  usePeriodMultiRoomPricing,
  PricingStep,
} from "@/hooks/usePeriodMultiRoomPricing";
import type { RoomTypeFields } from "@/types/periodMultiRoomPricing";

interface PeriodMultiRoomPricingProps {
  hostingId: string;
  periodId: string;
  periodName: string;
  onClose?: () => void;
}

export default function PeriodMultiRoomPricing({
  hostingId,
  periodId,
  periodName,
  onClose,
}: PeriodMultiRoomPricingProps) {
  const {
    currentStep,
    allRoomTypes,
    availableRoomTypesForSelection,
    combinationsForList, // Utilisé par CombinationList
    selectedRoomTypeIds,
    selectedCombinationId, // Toujours utile pour savoir quelle combi est sélectionnée
    currentPriceItems,
    isPricingModalOpen,
    isLoadingRoomTypes,
    isLoadingCombinations,
    isLoadingData,
    isSubmitting,
    errors,
    handleToggleRoomTypeSelection,
    proceedToSelectCombination,
    goBackToSelectRooms,
    handleSelectCombination,
    closePricingModal,
    handleUpdatePriceInModal,
    handleSubmitPricesFromModal,
  } = usePeriodMultiRoomPricing({ hostingId, periodId });

  if (currentStep === PricingStep.SelectRooms && isLoadingRoomTypes) {
    return <div>Chargement des types de chambre...</div>;
  }
  if (
    currentStep === PricingStep.SelectCombination &&
    (isLoadingRoomTypes || isLoadingCombinations)
  ) {
    return <div>Chargement des combinaisons tarifaires...</div>;
  }

  if (errors.roomTypesError || errors.combinationsError) {
    return (
      <div className="p-4 text-center text-red-600">
        Erreur lors du chargement des données. Veuillez réessayer.
      </div>
    );
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case PricingStep.SelectRooms:
        return (
          <>
            <h4 className="font-medium text-slate-600 mb-3">
              1. Sélectionner les types de chambre
            </h4>
            {allRoomTypes.length === 0 ? (
              <p className="text-sm text-slate-500">
                Aucun type de chambre configuré pour cet hébergement.
              </p>
            ) : (
              <div className="max-h-72 flex gap-2 overflow-y-auto border rounded-md p-3 bg-white mb-4">
                {availableRoomTypesForSelection.map((room: RoomTypeFields) => {
                  const isSelected = selectedRoomTypeIds.includes(room.id);
                  const isDisabled = !allRoomTypes.find(
                    (rt) => rt.id === room.id
                  );

                  return (
                    <label
                      key={room.id}
                      className={`flex  items-center gap-3 p-2 rounded-md cursor-pointer transition-colors hover:bg-slate-100 ${
                        isSelected
                          ? "bg-blue-50 border border-blue-200"
                          : "bg-white"
                      } ${isDisabled ? "opacity-50 cursor-not-allowed" : ""}`}
                      htmlFor={`room-${room.id}-multistep`}
                    >
                      <input
                        type="checkbox"
                        id={`room-${room.id}-multistep`}
                        checked={isSelected}
                        onChange={() =>
                          !isDisabled && handleToggleRoomTypeSelection(room.id)
                        }
                        disabled={isDisabled}
                        className="sr-only peer"
                      />
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-blue-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                      <div className="flex-grow">
                        <span className="font-medium text-sm text-slate-700">
                          {room.name}
                        </span>
                        {room.type && (
                          <p className="text-xs text-slate-500">{room.type}</p>
                        )}
                      </div>
                      <Bed className="w-5 h-5 text-slate-400" />
                    </label>
                  );
                })}
              </div>
            )}
            {selectedRoomTypeIds.length > 0 &&
              !isLoadingCombinations &&
              availableRoomTypesForSelection.length !== allRoomTypes.length && (
                <p className="text-xs text-slate-500 italic mb-4">
                  Certains types de chambres sont masqués car ils ne partagent
                  pas de combinaisons tarifaires communes avec les chambres déjà
                  sélectionnées.
                </p>
              )}
            <div className="flex justify-end">
              <Button
                onClick={proceedToSelectCombination}
                disabled={selectedRoomTypeIds.length === 0}
                variant="primary"
              >
                Continuer <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </>
        );

      case PricingStep.SelectCombination:
        return (
          <>
            <h4 className="font-medium text-slate-600 mb-3">
              2. Sélectionner une combinaison tarifaire commune
            </h4>
            <CombinationList
              combinations={combinationsForList}
              selectedCombinationId={selectedCombinationId}
              isLoading={isLoadingData} // Peut-être un isLoading spécifique pour les combinaisons si SWR le permet
              onSelect={handleSelectCombination} // Ouvre la modale PricingForm
              // pricesByCombination: undefined, // Si CombinationList a besoin de ça, il faudra le fournir.
              // Pour une nouvelle définition de prix, ce n'est peut-être pas nécessaire.
            />
            <div className="mt-6 flex justify-between">
              <Button onClick={goBackToSelectRooms} variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" /> Retour
              </Button>
              {/* Le bouton "Définir les tarifs" est implicitement géré par onSelect de CombinationList */}
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-4 bg-slate-50 rounded-md shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-slate-700">
          Définir les tarifs pour la période : {periodName}
        </h3>
        {onClose && (
          <Button variant="transparent" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      <div>{renderStepContent()}</div>

      <Modal
        isOpen={isPricingModalOpen}
        onClose={closePricingModal}
        title={
          selectedCombinationId && combinationsForList
            ? `Tarification pour ${
                combinationsForList.find((c) => c.id === selectedCombinationId)
                  ?.name || ""
              } (${periodName})`
            : "Définir les tarifs"
        }
        classNames={{ content: "max-w-4xl" }}
      >
        {selectedCombinationId && (
          <PricingForm
            combinationId={selectedCombinationId}
            prices={currentPriceItems}
            isLoading={isSubmitting}
            onUpdatePrice={handleUpdatePriceInModal}
            onSubmit={handleSubmitPricesFromModal}
            onCancel={closePricingModal}
          />
        )}
      </Modal>
    </div>
  );
}
