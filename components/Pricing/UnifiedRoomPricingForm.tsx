import React, { useCallback } from "react";
import { Controller, Control } from "react-hook-form";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { AgeTypeSection } from "./RoomPricingComponents";
import PricingTableDisplay from "@/components/Hosting/pricing/PricingTableDisplay";
import {
  RoomPricingFormData,
  AgeTypeFormData,
  RoomPricing,
  OrganizedAgeTypes,
  RoomPricingMode,
  AgeTypePrice,
  PreloadPurchasePricingState,
} from "@/types/hostingPricing";
import { ParamSettingLink } from "@/components/Links";
import { PricingType } from "@prisma/client";
import { getRoomPricingForDate } from "@/hooks/hosting/usePreloadPurchasePricing";

interface PricingActions {
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId: string, position?: number) => void;
  removeAgeType: (roomIndex: number, ageTypePriceIndex: number) => void;
  updateAgeTypePrice: (
    roomIndex: number,
    ageTypePriceIndex: number,
    price: number
  ) => void;
}

interface UnifiedRoomPricingFormProps {
  mode: RoomPricingMode;
  ageTypes: AgeTypeFormData[];
  roomsPricing: RoomPricing[];
  control: Control<RoomPricingFormData>;
  setValue: (name: string, value: unknown) => void;
  actions: PricingActions;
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
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
  purchasePricingData?: PreloadPurchasePricingState;
  currentDate?: Date | string;
  pricingType?: PricingType;
}

// Open/Closed Principle: Composant base extensible
const PricingSection: React.FC<{
  title: string;
  icon: string;
  bgColor: string;
  borderColor: string;
  children: React.ReactNode;
}> = ({ title, icon, bgColor, borderColor, children }) => (
  <div
    className={`${bgColor} border-2 ${borderColor} rounded-lg p-6 shadow-sm`}
  >
    <div className={`flex items-center mb-4 pb-3 border-b-2 ${borderColor}`}>
      <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center mr-3">
        <span className="text-white font-bold text-sm">{icon}</span>
      </div>
      <h3 className="text-lg font-bold text-gray-900">{title}</h3>
    </div>
    {children}
  </div>
);

// Interface Segregation: Composants spécialisés
export const BasePricingFields: React.FC<{
  basePrice: number;
  minimumPrice: number;
  onBasePriceChange: (price: number) => void;
  onMinimumPriceChange: (price: number) => void;
  control?: Control<RoomPricingFormData>;
  roomIndex?: number;
  isBulk?: boolean;
  purchasePricingData?: PreloadPurchasePricingState;
  currentDate?: Date | string;
  pricingType?: PricingType;
  roomId?: string;
}> = ({
  basePrice,
  minimumPrice,
  onBasePriceChange,
  onMinimumPriceChange,
  control,
  roomIndex,
  isBulk = false,
  purchasePricingData,
  currentDate,
  pricingType,
  roomId,
}) => {
  // Récupérer les prix d'achat si on est en mode SALE et qu'on a les données
  let purchaseBasePrice: number | null = null;
  let purchaseMinimumPrice: number | null = null;

  if (
    pricingType === PricingType.SALE &&
    purchasePricingData &&
    currentDate &&
    roomId
  ) {
    const roomPurchasePricing = getRoomPricingForDate(
      purchasePricingData,
      currentDate,
      roomId
    );
    if (roomPurchasePricing) {
      purchaseBasePrice = roomPurchasePricing.basePrice;
      purchaseMinimumPrice = roomPurchasePricing.minimumPrice;
    }
  }

  return (
    <PricingSection
      title="Tarification de la chambre"
      icon="💰"
      bgColor="bg-gray-50"
      borderColor="border-gray-300"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="w-full">
          {/* Afficher le prix d'achat au-dessus du LabelBlock si disponible */}
          {purchaseBasePrice !== null && (
            <div className="text-xs text-red-600 font-medium mb-1">
              Achat: {parseFloat(purchaseBasePrice.toFixed(1))}
            </div>
          )}
          <LabelBlock
            label="Tarif de base - chambre"
            className={{ containerOuter: "w-full" }}
          >
            {isBulk || !control || roomIndex === undefined ? (
              <Input
                type="number"
                step="0.01"
                min="0"
                value={basePrice}
                onChange={(e) =>
                  onBasePriceChange(parseFloat(e.target.value) || 0)
                }
                className="w-full px-3 py-2 text-lg"
                placeholder="0.00"
              />
            ) : (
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
                      onBasePriceChange(value);
                    }}
                    className="w-full px-3 py-2 text-lg"
                    placeholder="0.00"
                  />
                )}
              />
            )}
          </LabelBlock>
        </div>

        <div className="w-full">
          {/* Afficher le prix d'achat minimum au-dessus du LabelBlock si disponible */}
          {purchaseMinimumPrice !== null && (
            <div className="text-xs text-red-600 font-medium mb-1">
              Achat: {parseFloat(purchaseMinimumPrice.toFixed(1))}
            </div>
          )}
          <LabelBlock
            label="Tarif minimum"
            className={{ containerOuter: "w-full" }}
          >
            {isBulk || !control || roomIndex === undefined ? (
              <Input
                type="number"
                step="0.01"
                min="0"
                value={minimumPrice}
                onChange={(e) =>
                  onMinimumPriceChange(parseFloat(e.target.value) || 0)
                }
                className="w-full px-3 py-2 text-lg"
                placeholder="0.00"
              />
            ) : (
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
                      onMinimumPriceChange(value);
                    }}
                    className="w-full px-3 py-2 text-lg"
                    placeholder="0.00"
                  />
                )}
              />
            )}
          </LabelBlock>
        </div>
      </div>
    </PricingSection>
  );
};

// Dependency Inversion: Logique d'âge types abstrait
export const AgeTypePricingSections: React.FC<{
  organizedAgeTypes: OrganizedAgeTypes;
  roomIndex: number;
  control: Control<RoomPricingFormData>;
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  actions: Pick<
    PricingActions,
    "addAgeType" | "removeAgeType" | "updateAgeTypePrice"
  >;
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
  canRemove: boolean;
}> = ({
  organizedAgeTypes,
  roomIndex,
  control,
  roomPricing,
  ageTypes,
  actions,
  getAgeTypeLabel,
  getAgeTypePosition,
  canRemove,
}) => {
  const { adultTypes, regularTypes, outsideParentRoomTypes } =
    organizedAgeTypes;

  return (
    <>
      <PricingSection
        title="Adultes"
        icon="👨"
        bgColor="bg-blue-50"
        borderColor="border-blue-200"
      >
        <ParamSettingLink className="mb-2" />
        <AgeTypeSection
          items={adultTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onAdd={(ageTypeId, position) =>
            actions.addAgeType(roomIndex, ageTypeId, position)
          }
          onRemove={actions.removeAgeType}
          onUpdatePrice={actions.updateAgeTypePrice}
          getAgeTypeLabel={getAgeTypeLabel}
          showAddButton
          isAdult
          canRemove={canRemove}
        />
      </PricingSection>

      <PricingSection
        title="Enfants dans la chambre des parents"
        icon="🏠"
        bgColor="bg-green-50"
        borderColor="border-green-200"
      >
        <ParamSettingLink className="mb-2" />
        <AgeTypeSection
          items={regularTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onRemove={actions.removeAgeType}
          onUpdatePrice={actions.updateAgeTypePrice}
          getAgeTypeLabel={getAgeTypeLabel}
          getAgeTypePosition={getAgeTypePosition}
          showAddButton
          onAdd={(ageTypeId, position) =>
            actions.addAgeType(roomIndex, ageTypeId, position)
          }
          canRemove={canRemove}
        />
      </PricingSection>

      {outsideParentRoomTypes.length > 0 && (
        <PricingSection
          title="Enfants en dehors de la chambre des parents"
          icon="🚪"
          bgColor="bg-orange-50"
          borderColor="border-orange-300"
        >
          <ParamSettingLink className="mb-2" />
          <AgeTypeSection
            items={outsideParentRoomTypes}
            isVertical
            roomIndex={roomIndex}
            control={control}
            roomPricing={roomPricing}
            ageTypes={ageTypes}
            onRemove={actions.removeAgeType}
            onUpdatePrice={actions.updateAgeTypePrice}
            getAgeTypeLabel={getAgeTypeLabel}
            getAgeTypePosition={getAgeTypePosition}
            onAdd={(ageTypeId, position) =>
              actions.addAgeType(roomIndex, ageTypeId, position)
            }
            showAddButton
            canRemove={canRemove}
          />
        </PricingSection>
      )}
    </>
  );
};

// Composant principal unifié

// TODO: To be removed if the other one works everywhere
const UnifiedRoomPricingForm: React.FC<UnifiedRoomPricingFormProps> = ({
  mode,
  ageTypes,
  roomsPricing,
  control,
  setValue,
  actions,
  purchasePricingData,
  currentDate,
  pricingType,
}) => {
  const isBulkMode = mode.type === "bulk";

  // Pour le mode bulk, on utilise le premier room comme référence
  const roomPricing = roomsPricing.find((rp) =>
    mode.roomIds.includes(rp.roomId)
  );

  // Fonction pour appliquer les changements à toutes les chambres en mode bulk
  const applyBulkChanges = useCallback(
    (updateFn: (roomId: string, roomIndex: number) => void) => {
      if (isBulkMode) {
        mode.roomIds.forEach((roomId) => {
          const roomIndex = roomsPricing.findIndex(
            (rp) => rp.roomId === roomId
          );
          if (roomIndex !== -1) {
            updateFn(roomId, roomIndex);
          }
        });
      }
    },
    [isBulkMode, mode.roomIds, roomsPricing]
  );

  const handleBasePriceChange = useCallback(
    (price: number) => {
      if (isBulkMode) {
        applyBulkChanges((roomId, roomIndex) => {
          setValue(`roomsPricing.${roomIndex}.basePrice`, price);
        });
      } else if (roomPricing) {
        actions.updateBasePrice(roomPricing.roomId, price);
      }
    },
    [isBulkMode, applyBulkChanges, setValue, actions, roomPricing]
  );

  const handleMinimumPriceChange = useCallback(
    (price: number) => {
      if (isBulkMode) {
        applyBulkChanges((roomId, roomIndex) => {
          setValue(`roomsPricing.${roomIndex}.minimumPrice`, price);
        });
      } else if (roomPricing) {
        actions.updateMinimumPrice(roomPricing.roomId, price);
      }
    },
    [isBulkMode, applyBulkChanges, setValue, actions, roomPricing]
  );

  const roomIndex = roomsPricing.findIndex(
    (rp) => rp.roomId === roomPricing?.roomId
  );

  // Handler pour mettre à jour tous les prix d'âge d'un coup
  const handleUpdatePricing = React.useCallback(
    (ageTypePrices: AgeTypePrice[]) => {
      if (isBulkMode) {
        applyBulkChanges((roomId, rIndex) => {
          setValue(`roomsPricing.${rIndex}.ageTypePrices`, ageTypePrices);
        });
      } else {
        setValue(`roomsPricing.${roomIndex}.ageTypePrices`, ageTypePrices);
      }
    },
    [isBulkMode, applyBulkChanges, setValue, roomIndex]
  );

  if (!roomPricing) {
    return (
      <div className="text-center py-8 text-gray-500">
        Aucune chambre sélectionnée pour la tarification
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PricingTableDisplay
        ageTypes={ageTypes}
        roomPricing={roomPricing}
        onUpdatePricing={handleUpdatePricing}
        purchasePricingData={purchasePricingData}
        currentDate={currentDate}
        pricingType={pricingType}
      />

      <BasePricingFields
        basePrice={roomPricing.basePrice ?? 0}
        minimumPrice={roomPricing.minimumPrice ?? 0}
        onBasePriceChange={handleBasePriceChange}
        onMinimumPriceChange={handleMinimumPriceChange}
        control={isBulkMode ? undefined : control}
        roomIndex={isBulkMode ? undefined : roomIndex}
        isBulk={isBulkMode}
        purchasePricingData={purchasePricingData}
        currentDate={currentDate}
        pricingType={pricingType}
        roomId={roomPricing.roomId}
      />
    </div>
  );
};

export default UnifiedRoomPricingForm;
export type { RoomPricingMode, PricingActions, UnifiedRoomPricingFormProps };
