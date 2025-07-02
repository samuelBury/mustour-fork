import React, { useState, useCallback } from "react";
import { Controller, Control } from "react-hook-form";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { AgeTypeSection } from "./RoomPricingComponents";
import {
  RoomPricingFormData,
  AgeTypeFormData,
  RoomPricing,
  AgeTypePrice,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";

interface RoomPricingMode {
  type: "single" | "bulk";
  roomIds: string[];
}

interface PricingActions {
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId: string) => void;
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
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

// Single Responsibility: Gestion des prix en masse
class BulkPricingManager {
  private bulkBasePrice: number = 0;
  private bulkMinimumPrice: number = 0;
  private bulkAgeTypePrices: AgeTypePrice[] = [];

  constructor(
    private roomIds: string[],
    private roomsPricing: RoomPricing[],
    private setValue: (name: string, value: unknown) => void
  ) {
    this.initializeFromFirstRoom();
  }

  private initializeFromFirstRoom(): void {
    const firstRoom = this.roomsPricing.find((rp) =>
      this.roomIds.includes(rp.roomId)
    );
    if (firstRoom) {
      this.bulkBasePrice = firstRoom.basePrice || 0;
      this.bulkMinimumPrice = firstRoom.minimumPrice || 0;
      this.bulkAgeTypePrices = [...(firstRoom.ageTypePrices || [])];
    }
  }

  getBulkPrices() {
    return {
      basePrice: this.bulkBasePrice,
      minimumPrice: this.bulkMinimumPrice,
      ageTypePrices: this.bulkAgeTypePrices,
    };
  }

  updateBulkBasePrice(price: number): void {
    this.bulkBasePrice = price;
    this.applyToAllRooms();
  }

  updateBulkMinimumPrice(price: number): void {
    this.bulkMinimumPrice = price;
    this.applyToAllRooms();
  }

  updateBulkAgeTypePrices(prices: AgeTypePrice[]): void {
    this.bulkAgeTypePrices = prices;
    this.applyToAllRooms();
  }

  // Méthode pour mettre à jour un prix d'age type spécifique
  updateBulkAgeTypePrice(ageTypeIndex: number, price: number): void {
    if (this.bulkAgeTypePrices[ageTypeIndex]) {
      this.bulkAgeTypePrices[ageTypeIndex] = {
        ...this.bulkAgeTypePrices[ageTypeIndex],
        price: price,
      };
      this.applyToAllRooms();
    }
  }

  // Méthode pour ajouter un age type
  addBulkAgeType(ageTypeId: string): void {
    const newPosition =
      this.bulkAgeTypePrices.filter((atp) => atp.ageTypeId === ageTypeId)
        .length + 1;

    this.bulkAgeTypePrices.push({
      ageTypeId,
      price: 0,
      position: newPosition,
    });
    this.applyToAllRooms();
  }

  // Méthode pour supprimer un age type
  removeBulkAgeType(index: number): void {
    this.bulkAgeTypePrices.splice(index, 1);
    this.applyToAllRooms();
  }

  private applyToAllRooms(): void {
    this.roomIds.forEach((roomId) => {
      const roomIndex = this.roomsPricing.findIndex(
        (rp) => rp.roomId === roomId
      );
      if (roomIndex !== -1) {
        this.setValue(
          `roomsPricing.${roomIndex}.basePrice`,
          this.bulkBasePrice
        );
        this.setValue(
          `roomsPricing.${roomIndex}.minimumPrice`,
          this.bulkMinimumPrice
        );
        this.setValue(`roomsPricing.${roomIndex}.ageTypePrices`, [
          ...this.bulkAgeTypePrices,
        ]);
      }
    });
  }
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
const BasePricingFields: React.FC<{
  basePrice: number;
  minimumPrice: number;
  onBasePriceChange: (price: number) => void;
  onMinimumPriceChange: (price: number) => void;
  control?: Control<RoomPricingFormData>;
  roomIndex?: number;
  isBulk?: boolean;
}> = ({
  basePrice,
  minimumPrice,
  onBasePriceChange,
  onMinimumPriceChange,
  control,
  roomIndex,
  isBulk = false,
}) => (
  <PricingSection
    title="Tarification de la chambre"
    icon="💰"
    bgColor="bg-gray-50"
    borderColor="border-gray-300"
  >
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            onChange={(e) => onBasePriceChange(parseFloat(e.target.value) || 0)}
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
  </PricingSection>
);

// Dependency Inversion: Logique d'âge types abstrait
const AgeTypePricingSections: React.FC<{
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
  canRemove: boolean;
}> = ({
  organizedAgeTypes,
  roomIndex,
  control,
  roomPricing,
  ageTypes,
  actions,
  getAgeTypeLabel,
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
        <AgeTypeSection
          title=""
          items={adultTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onAdd={(ageTypeId) => actions.addAgeType(roomIndex, ageTypeId)}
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
        <AgeTypeSection
          title=""
          items={regularTypes}
          roomIndex={roomIndex}
          control={control}
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onRemove={actions.removeAgeType}
          onUpdatePrice={actions.updateAgeTypePrice}
          getAgeTypeLabel={getAgeTypeLabel}
          showAddButton={false}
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
          <AgeTypeSection
            title=""
            items={outsideParentRoomTypes}
            isVertical
            roomIndex={roomIndex}
            control={control}
            roomPricing={roomPricing}
            ageTypes={ageTypes}
            onRemove={actions.removeAgeType}
            onUpdatePrice={actions.updateAgeTypePrice}
            getAgeTypeLabel={getAgeTypeLabel}
            canRemove={canRemove}
          />
        </PricingSection>
      )}
    </>
  );
};

// Composant principal unifié
const UnifiedRoomPricingForm: React.FC<UnifiedRoomPricingFormProps> = ({
  mode,
  ageTypes,
  roomsPricing,
  control,
  setValue,
  actions,
  getAgeTypeLabel,
  organizeAgeTypes,
}) => {
  const [bulkManager] = useState(
    () => new BulkPricingManager(mode.roomIds, roomsPricing, setValue)
  );

  const isBulkMode = mode.type === "bulk";

  // Pour le mode bulk, on utilise le premier room comme référence
  const roomPricing = isBulkMode
    ? roomsPricing.find((rp) => mode.roomIds.includes(rp.roomId))
    : roomsPricing.find((rp) => mode.roomIds.includes(rp.roomId));

  const handleBasePriceChange = useCallback(
    (price: number) => {
      if (isBulkMode && roomPricing) {
        bulkManager.updateBulkBasePrice(price);
      } else if (roomPricing) {
        actions.updateBasePrice(roomPricing.roomId, price);
      }
    },
    [isBulkMode, bulkManager, actions, roomPricing]
  );

  const handleMinimumPriceChange = useCallback(
    (price: number) => {
      if (isBulkMode && roomPricing) {
        bulkManager.updateBulkMinimumPrice(price);
      } else if (roomPricing) {
        actions.updateMinimumPrice(roomPricing.roomId, price);
      }
    },
    [isBulkMode, bulkManager, actions, roomPricing]
  );

  const handleAgeTypePriceChange = useCallback(
    (roomIndex: number, ageTypeIndex: number, price: number) => {
      if (isBulkMode) {
        bulkManager.updateBulkAgeTypePrice(ageTypeIndex, price);
      } else {
        actions.updateAgeTypePrice(roomIndex, ageTypeIndex, price);
      }
    },
    [isBulkMode, bulkManager, actions]
  );

  // Handler pour ajouter un age type
  const handleAddAgeType = useCallback(
    (roomIndex: number, ageTypeId: string) => {
      if (isBulkMode) {
        bulkManager.addBulkAgeType(ageTypeId);
      } else {
        actions.addAgeType(roomIndex, ageTypeId);
      }
    },
    [isBulkMode, bulkManager, actions]
  );

  // Handler pour supprimer un age type
  const handleRemoveAgeType = useCallback(
    (roomIndex: number, ageTypeIndex: number) => {
      if (isBulkMode) {
        bulkManager.removeBulkAgeType(ageTypeIndex);
      } else {
        actions.removeAgeType(roomIndex, ageTypeIndex);
      }
    },
    [isBulkMode, bulkManager, actions]
  );

  if (!roomPricing) {
    return (
      <div className="text-center py-8 text-gray-500">
        Aucune chambre sélectionnée pour la tarification
      </div>
    );
  }

  const roomIndex = roomsPricing.findIndex(
    (rp) => rp.roomId === roomPricing.roomId
  );
  const organizedAgeTypes = organizeAgeTypes(roomPricing);
  const canRemove = roomPricing.ageTypePrices.length > 1;

  const bulkPrices = isBulkMode ? bulkManager.getBulkPrices() : null;

  return (
    <div className="space-y-6">
      <AgeTypePricingSections
        organizedAgeTypes={organizedAgeTypes}
        roomIndex={roomIndex}
        control={control}
        roomPricing={roomPricing}
        ageTypes={ageTypes}
        actions={{
          addAgeType: handleAddAgeType,
          removeAgeType: handleRemoveAgeType,
          updateAgeTypePrice: handleAgeTypePriceChange,
        }}
        getAgeTypeLabel={getAgeTypeLabel}
        canRemove={canRemove}
      />

      <BasePricingFields
        basePrice={bulkPrices?.basePrice ?? roomPricing.basePrice ?? 0}
        minimumPrice={bulkPrices?.minimumPrice ?? roomPricing.minimumPrice ?? 0}
        onBasePriceChange={handleBasePriceChange}
        onMinimumPriceChange={handleMinimumPriceChange}
        control={isBulkMode ? undefined : control}
        roomIndex={isBulkMode ? undefined : roomIndex}
        isBulk={isBulkMode}
      />
    </div>
  );
};

export default UnifiedRoomPricingForm;
export type { RoomPricingMode, PricingActions, UnifiedRoomPricingFormProps };
