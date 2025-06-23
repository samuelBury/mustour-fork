import React from "react";
import { Control } from "react-hook-form";
import {
  RoomPricingFormData,
  AgeTypeFormData,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";
import { Controller } from "react-hook-form";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { AgeTypeSection } from "./RoomPricingComponents";

interface RoomPricingFormProps {
  roomsPricing: RoomPricingFormData["roomsPricing"];
  selectedRoomIds: string[];
  ageTypes: AgeTypeFormData[];
  control: Control<RoomPricingFormData>;
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId: string) => void;
  removeAgeType: (roomIndex: number, ageTypePriceIndex: number) => void;
  updateAgeTypePrice: (
    roomIndex: number,
    ageTypePriceIndex: number,
    price: number
  ) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricingFormData["roomsPricing"][0],
    ageTypePriceIndex: number
  ) => string;
  organizeAgeTypes: (
    roomPricing: RoomPricingFormData["roomsPricing"][0] | undefined
  ) => OrganizedAgeTypes;
}

const RoomPricingForm: React.FC<RoomPricingFormProps> = ({
  roomsPricing,
  selectedRoomIds,
  ageTypes,
  control,
  updateBasePrice,
  updateMinimumPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  getAgeTypeLabel,
  organizeAgeTypes,
}) => {
  // Si aucune chambre n'est sélectionnée, ne rien afficher
  if (selectedRoomIds.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        Sélectionnez au moins une chambre pour configurer les tarifs
      </div>
    );
  }

  // Utiliser la première chambre sélectionnée comme référence pour le formulaire
  const firstSelectedRoomPricing = roomsPricing.find((rp) =>
    selectedRoomIds.includes(rp.roomId)
  );
  if (!firstSelectedRoomPricing) {
    return null;
  }

  const roomIndex = roomsPricing.findIndex(
    (rp) => rp.roomId === firstSelectedRoomPricing.roomId
  );
  const { adultTypes, regularTypes, outsideParentRoomTypes } = organizeAgeTypes(
    firstSelectedRoomPricing
  );
  const canRemove = firstSelectedRoomPricing.ageTypePrices.length > 1;

  // Handlers qui appliquent les changements à toutes les chambres sélectionnées
  const handleBasePriceChange = (value: number) => {
    selectedRoomIds.forEach((roomId) => {
      updateBasePrice(roomId, value);
    });
  };

  const handleMinimumPriceChange = (value: number) => {
    selectedRoomIds.forEach((roomId) => {
      updateMinimumPrice(roomId, value);
    });
  };

  const handleAddAgeType = (ageTypeId: string) => {
    selectedRoomIds.forEach((roomId) => {
      const idx = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (idx !== -1) {
        // Vérifier si ce type d'âge n'existe pas déjà dans cette chambre
        const roomPricing = roomsPricing[idx];
        const alreadyExists = roomPricing.ageTypePrices.some(
          (atp) => atp.ageTypeId === ageTypeId
        );
        if (!alreadyExists) {
          addAgeType(idx, ageTypeId);
        }
      }
    });
  };

  const handleRemoveAgeType = (roomIdx: number, ageTypePriceIndex: number) => {
    // Récupérer l'ageTypeId à partir du premier roomPricing de référence
    const referenceRoom = roomsPricing[roomIdx];
    if (!referenceRoom || !referenceRoom.ageTypePrices[ageTypePriceIndex])
      return;

    const ageTypeIdToRemove =
      referenceRoom.ageTypePrices[ageTypePriceIndex].ageTypeId;

    selectedRoomIds.forEach((roomId) => {
      const idx = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (idx !== -1) {
        // Trouver l'index du type d'âge correspondant dans cette chambre
        const roomPricing = roomsPricing[idx];
        const localIndex = roomPricing.ageTypePrices.findIndex(
          (atp) => atp.ageTypeId === ageTypeIdToRemove
        );
        if (localIndex !== -1) {
          removeAgeType(idx, localIndex);
        }
      }
    });
  };

  const handleUpdateAgeTypePrice = (
    roomIdx: number,
    ageTypePriceIndex: number,
    price: number
  ) => {
    // Récupérer l'ageTypeId à partir du premier roomPricing de référence
    const referenceRoom = roomsPricing[roomIdx];
    if (!referenceRoom || !referenceRoom.ageTypePrices[ageTypePriceIndex])
      return;

    const ageTypeIdToUpdate =
      referenceRoom.ageTypePrices[ageTypePriceIndex].ageTypeId;

    selectedRoomIds.forEach((roomId) => {
      const idx = roomsPricing.findIndex((rp) => rp.roomId === roomId);
      if (idx !== -1) {
        // Trouver l'index du type d'âge correspondant dans cette chambre
        const roomPricing = roomsPricing[idx];
        const localIndex = roomPricing.ageTypePrices.findIndex(
          (atp) => atp.ageTypeId === ageTypeIdToUpdate
        );
        if (localIndex !== -1) {
          updateAgeTypePrice(idx, localIndex, price);
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Adultes */}
      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 shadow-sm">
        <div className="flex items-center mb-4 pb-3 border-b-2 border-blue-300">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center mr-3">
            <span className="text-white font-bold text-sm">👨</span>
          </div>
          <h3 className="text-lg font-bold text-blue-900">Adultes</h3>
        </div>
        <AgeTypeSection
          title=""
          items={adultTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={firstSelectedRoomPricing}
          ageTypes={ageTypes}
          onAdd={handleAddAgeType}
          onRemove={handleRemoveAgeType}
          onUpdatePrice={handleUpdateAgeTypePrice}
          getAgeTypeLabel={getAgeTypeLabel}
          showAddButton
          isAdult
          canRemove={canRemove}
        />
      </div>

      {/* Section 2: Enfants dans la chambre des parents */}
      <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6 shadow-sm">
        <div className="flex items-center mb-4 pb-3 border-b-2 border-green-300">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mr-3">
            <span className="text-white font-bold text-sm">🏠</span>
          </div>
          <h3 className="text-lg font-bold text-green-900">
            Enfants dans la chambre des parents
          </h3>
        </div>
        <AgeTypeSection
          title=""
          items={regularTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={firstSelectedRoomPricing}
          ageTypes={ageTypes}
          onRemove={handleRemoveAgeType}
          onUpdatePrice={handleUpdateAgeTypePrice}
          getAgeTypeLabel={getAgeTypeLabel}
          showAddButton={false}
          canRemove={canRemove}
        />
      </div>

      {/* Section 3: Enfants en dehors de la chambre des parents */}
      {outsideParentRoomTypes.length > 0 && (
        <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-6 shadow-sm">
          <div className="flex items-center mb-4 pb-3 border-b-2 border-orange-400">
            <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center mr-3">
              <span className="text-white font-bold text-sm">🚪</span>
            </div>
            <h3 className="text-lg font-bold text-orange-900">
              Enfants en dehors de la chambre des parents
            </h3>
          </div>
          <AgeTypeSection
            title=""
            items={outsideParentRoomTypes}
            isVertical
            roomIndex={roomIndex}
            control={control}
            roomPricing={firstSelectedRoomPricing}
            ageTypes={ageTypes}
            onRemove={handleRemoveAgeType}
            onUpdatePrice={handleUpdateAgeTypePrice}
            getAgeTypeLabel={getAgeTypeLabel}
            canRemove={canRemove}
          />
        </div>
      )}

      {/* Prix de base et minimum */}
      <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6 shadow-sm">
        <div className="flex items-center mb-4 pb-3 border-b-2 border-gray-400">
          <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center mr-3">
            <span className="text-white font-bold text-sm">💰</span>
          </div>
          <h3 className="text-lg font-bold text-gray-900">
            Tarification{" "}
            {selectedRoomIds.length > 1 ? "des chambres" : "de la chambre"}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <LabelBlock
            label="Tarif de base - chambre"
            className={{ containerOuter: "w-full" }}
          >
            <Controller
              name={`roomsPricing.${roomIndex}.basePrice`}
              control={control}
              render={({ field }) => (
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={field.value || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    field.onChange(value);
                    handleBasePriceChange(value);
                  }}
                  className="w-full px-3 py-2 text-lg"
                  placeholder="0.00"
                />
              )}
            />
          </LabelBlock>

          <LabelBlock
            label="Tarif minimum"
            className={{ containerOuter: "w-full" }}
          >
            <Controller
              name={`roomsPricing.${roomIndex}.minimumPrice`}
              control={control}
              render={({ field }) => (
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={field.value || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    field.onChange(value);
                    handleMinimumPriceChange(value);
                  }}
                  className="w-full px-3 py-2 text-lg"
                  placeholder="0.00"
                />
              )}
            />
          </LabelBlock>
        </div>
      </div>
    </div>
  );
};

export default RoomPricingForm;
