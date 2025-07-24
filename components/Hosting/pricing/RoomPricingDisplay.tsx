// RoomPricingDisplay.tsx
import React, { useCallback } from "react";
import { Control } from "react-hook-form";
import {
  RoomPricing,
  AgeTypeFormData,
  OrganizedAgeTypes,
  RoomPricingFormData,
  AgeTypePrice,
} from "@/types/hostingPricing";
import { RoomPricingActions } from "@/hooks/hosting/useRoomPricing";
import PricingTableDisplay from "./PricingTableDisplay";
import { BasePricingFields } from "@/components/Pricing/UnifiedRoomPricingForm";

interface RoomPricingDisplayProps {
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  organizedAgeTypes: OrganizedAgeTypes;
  actions: RoomPricingActions;
  isBulk: boolean;

  control: Control<RoomPricingFormData>; // Control requis
}

const RoomPricingDisplay: React.FC<RoomPricingDisplayProps> = ({
  roomPricing,
  ageTypes,
  actions,
  isBulk,
  control,
}) => {
  // Trouver l'index de la chambre (vous pourriez le passer en prop si nécessaire)
  const roomIndex = 0;

  // Callback pour mettre à jour la tarification depuis le tableau
  const handleUpdatePricing = useCallback(
    (ageTypePrices: AgeTypePrice[]) => {
      // Remplacer tous les prix d'âge pour cette chambre
      actions.setAgeTypePrices(roomPricing.roomId, ageTypePrices);
    },
    [actions, roomPricing.roomId]
  );

  return (
    <div className="space-y-6">
      <PricingTableDisplay
        ageTypes={ageTypes}
        roomPricing={roomPricing}
        onUpdatePricing={handleUpdatePricing}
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
