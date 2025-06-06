"use client";

import {
  Bed,
  X,
  CheckSquare,
  Square,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import Button from "@/components/Button";
import { Modal } from "@/components/ui/Modal";
import PricingForm from "@/components/Hosting/pricing/PricingForm";
import CombinationList from "@/components/Hosting/Combinations/CombinationList";
import {
  usePeriodMultiRoomPricing,
  PricingStep,
} from "@/hooks/usePeriodMultiRoomPricing";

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
    combinationsForList,
    selectedRoomTypeIds,
    selectedCombinationId,
    isLoadingData,
    isSubmitting,
    isPricingModalOpen, // <- on le déstructure ici
    errors,
    handleToggleRoomTypeSelection,
    proceedToSelectCombination,
    goBackToSelectRooms,
    handleSelectCombination,
    currentPriceItems,
    closePricingModal,
    handleUpdatePriceInModal,
    handleSubmitPricesFromModal,
  } = usePeriodMultiRoomPricing({ hostingId, periodId });

  console.log("availableRoomTypesForSelection", availableRoomTypesForSelection);
  // step 1 ou 2
  const renderStepContent = () => {
    if (currentStep === PricingStep.SelectRooms) {
      return (
        <>
          <h4 className="font-medium text-slate-600 mb-3">
            1. Sélectionner les types de chambre
          </h4>
          {allRoomTypes.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucun type de chambre configuré.
            </p>
          ) : (
            <div className="max-h-72 flex gap-2 overflow-y-auto border rounded-md p-3 bg-white mb-4">
              {availableRoomTypesForSelection.map((room, index) => {
                const isSelected = selectedRoomTypeIds.includes(room.id);
                return (
                  <label
                    key={index}
                    className={`flex items-center gap-3 p-2 rounded-md cursor-pointer hover:bg-slate-100 transition-colors ${
                      isSelected
                        ? "bg-blue-50 border-blue-200 border"
                        : "bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleRoomTypeSelection(room.id)}
                      className="sr-only"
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
                    </div>
                    <Bed className="w-5 h-5 text-slate-400" />
                  </label>
                );
              })}
            </div>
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
    }

    // Sélection de la combinaison
    return (
      <>
        <h4 className="font-medium text-slate-600 mb-3">
          2. Sélectionner une combinaison commune
        </h4>
        <CombinationList
          combinations={combinationsForList}
          selectedCombinationId={selectedCombinationId}
          isLoading={isLoadingData}
          onSelect={handleSelectCombination}
        />
        <div className="mt-6 flex justify-between">
          <Button onClick={goBackToSelectRooms} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" /> Retour
          </Button>
        </div>
      </>
    );
  };

  return (
    <div className="p-4 bg-slate-50 rounded-md shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-slate-700">
          Définir les tarifs pour : {periodName}
        </h3>
        {onClose && (
          <Button variant="transparent" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      {isLoadingData ? (
        <div>Chargement...</div>
      ) : errors.combinationsError ? (
        <div className="text-center text-red-600">
          Erreur lors du chargement des tarifs.
        </div>
      ) : (
        renderStepContent()
      )}

      {/* Modal */}
      <Modal
        isOpen={isPricingModalOpen}
        onClose={closePricingModal}
        title={
          selectedCombinationId
            ? `Tarification - ${
                combinationsForList.find((c) => c.id === selectedCombinationId)
                  ?.name
              }`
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
