// RoomPricingDisplay.tsx
import React from "react";
import { Control } from "react-hook-form";
import {
  RoomPricing,
  AgeTypeFormData,
  OrganizedAgeTypes,
  RoomPricingFormData,
} from "@/types/hostingPricing";
import { RoomPricingActions } from "@/hooks/hosting/useRoomPricing";

// Importer les composants depuis le fichier original ou les fichiers séparés
import {
  AgeTypePricingSections,
  BasePricingFields,
} from "@/components/Pricing/UnifiedRoomPricingForm";

interface RoomPricingDisplayProps {
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  organizedAgeTypes: OrganizedAgeTypes;
  actions: RoomPricingActions;
  isBulk: boolean;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  getAgeTypePosition?: (
    ageTypeId: string,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => number;
  control: Control<RoomPricingFormData>; // Control requis
}

const RoomPricingDisplay: React.FC<RoomPricingDisplayProps> = ({
  roomPricing,
  ageTypes,
  organizedAgeTypes,
  actions,
  isBulk,
  getAgeTypeLabel,
  getAgeTypePosition,
  control,
}) => {
  // Trouver l'index de la chambre (vous pourriez le passer en prop si nécessaire)
  const roomIndex = 0;

  if (!control) {
    console.error("Control is undefined in RoomPricingDisplay");
    return <div>Erreur: Control manquant</div>;
  }

  return (
    <div className="space-y-6">
      <AgeTypePricingSections
        organizedAgeTypes={organizedAgeTypes}
        roomIndex={roomIndex}
        control={control} // S'assurer que control est passé
        roomPricing={roomPricing}
        ageTypes={ageTypes}
        actions={{
          addAgeType: (_, ageTypeId: string) =>
            actions.addAgeType(roomPricing.roomId, ageTypeId),
          removeAgeType: (_, ageTypePriceIndex: number) => {
            const ageTypePrice = roomPricing.ageTypePrices[ageTypePriceIndex];
            if (ageTypePrice) {
              actions.removeAgeType(
                roomPricing.roomId,
                ageTypePrice.id || ageTypePriceIndex.toString()
              );
            }
          },
          updateAgeTypePrice: (_, ageTypePriceIndex: number, price: number) => {
            const ageTypePrice = roomPricing.ageTypePrices[ageTypePriceIndex];
            if (ageTypePrice) {
              actions.updateAgeTypePrice(
                roomPricing.roomId,
                ageTypePrice.id || ageTypePriceIndex.toString(),
                price
              );
            }
          },
        }}
        getAgeTypeLabel={getAgeTypeLabel}
        getAgeTypePosition={getAgeTypePosition}
        canRemove={roomPricing.ageTypePrices.length > 1}
      />

      <BasePricingFields
        basePrice={roomPricing.basePrice ?? 0}
        minimumPrice={roomPricing.minimumPrice ?? 0}
        onBasePriceChange={(price: number) =>
          actions.updatePrice(roomPricing.roomId, "basePrice", price)
        }
        onMinimumPriceChange={(price: number) =>
          actions.updatePrice(roomPricing.roomId, "minimumPrice", price)
        }
        control={control} // Passer control si nécessaire
        roomIndex={roomIndex}
        isBulk={isBulk}
      />
    </div>
  );
};

export default RoomPricingDisplay;
