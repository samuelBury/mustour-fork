import React, { useState, useCallback } from "react";
import { Controller, Control, FieldValues } from "react-hook-form";
import { Trash2 } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import {
  AgeTypeFormData,
  RoomPricing,
  RoomPricingFormData,
} from "@/types/hostingRestoration";
import {
  AgeTypeWithIndex,
  AgeTypeSection,
  MessageDisplay,
} from "./RoomPricingComponents";

interface OrganizedAgeTypes {
  adultTypes: AgeTypeWithIndex[];
  regularTypes: AgeTypeWithIndex[];
  outsideParentRoomTypes: AgeTypeWithIndex[];
}

interface RoomPricingSimpleProps {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  periodName?: string;
}

const RoomPricingSimple: React.FC<RoomPricingSimpleProps> = ({
  hostingId,
  periodId,
  subPeriodId,
  periodName,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const {
    rooms,
    ageTypes,
    roomsPricing,
    isLoading,
    control,
    initializeRoomPricing,
    updateBasePrice,
    updateMinimumPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    updateAgeTypeSelection,
    removeRoom,
    getAgeTypeLabel,
    organizeAgeTypes,
    onSubmit,
    handleSubmit,
  } = useRoomPricing(hostingId, periodId, subPeriodId);

  const showMessage = useCallback((type: "error" | "success", text: string) => {
    setMessage({ type, text });
    // Auto-clear success messages after 3 seconds
    if (type === "success") {
      setTimeout(() => setMessage(null), 3000);
    }
  }, []);

  const handleSave = async (data: RoomPricingFormData) => {
    setIsSaving(true);
    setMessage(null);

    try {
      await onSubmit(data);
      showMessage("success", "Tarification sauvegardée avec succès");
    } catch (err) {
      showMessage("error", err.message || "Erreur lors de la sauvegarde");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveRoom = async (roomId: string) => {
    setMessage(null);

    try {
      await removeRoom(roomId);
      showMessage("success", "Configuration de la chambre supprimée");
    } catch (err) {
      showMessage("error", err.message || "Erreur lors de la suppression");
    }
  };

  const handleFormError = useCallback(
    (validationErrors: any) => {
      console.error("Erreurs de validation:", validationErrors);
      showMessage("error", "Veuillez corriger les erreurs dans le formulaire");
    },
    [showMessage]
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">
          Tarification des chambres - période : {periodName}
        </h2>
        {roomsPricing.length > 0 && (
          <Button
            type="button"
            onClick={handleSubmit(handleSave, handleFormError)}
            disabled={isSaving}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            {isSaving ? "Sauvegarde..." : "Sauvegarder tout"}
          </Button>
        )}
      </div>

      {/* Messages */}
      <MessageDisplay message={message} />

      {/* Liste des chambres disponibles */}
      <div className="grid grid-cols-1 gap-4">
        {rooms.map((room) => {
          const roomPricing = roomsPricing.find((rp) => rp.roomId === room.id);
          const isInitialized = !!roomPricing;
          return (
            <RoomCard
              key={room.id}
              room={room}
              roomPricing={roomPricing}
              isInitialized={isInitialized}
              ageTypes={ageTypes}
              control={control}
              roomsPricing={roomsPricing}
              onInitialize={initializeRoomPricing}
              onRemove={handleRemoveRoom}
              updateBasePrice={updateBasePrice}
              updateMinimumPrice={updateMinimumPrice}
              addAgeType={addAgeType}
              removeAgeType={removeAgeType}
              updateAgeTypePrice={updateAgeTypePrice}
              updateAgeTypeSelection={updateAgeTypeSelection}
              getAgeTypeLabel={getAgeTypeLabel}
              organizeAgeTypes={organizeAgeTypes}
            />
          );
        })}
      </div>

      {rooms.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          Aucune chambre trouvée pour cet hébergement.
        </div>
      )}
    </div>
  );
};

interface RoomPricingCardProps {
  room: { id: string; name: string };
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  control: Control<FieldValues>;
  roomsPricing: RoomPricing[];
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number) => void;
  removeAgeType: (roomIndex: number, ageTypeIndex: number) => void;
  updateAgeTypePrice: (
    roomIndex: number,
    ageTypeIndex: number,
    price: number
  ) => void;
  updateAgeTypeSelection: (
    roomIndex: number,
    ageTypeIndex: number,
    ageTypeId: string
  ) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

const RoomPricingCard: React.FC<RoomPricingCardProps> = ({
  room,
  roomPricing,
  ageTypes,
  control,
  roomsPricing,
  updateBasePrice,
  updateMinimumPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  updateAgeTypeSelection,
  getAgeTypeLabel,
  organizeAgeTypes,
}) => {
  const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === room.id);
  const { adultTypes, regularTypes, outsideParentRoomTypes } =
    organizeAgeTypes(roomPricing);

  const canRemove = roomPricing.ageTypePrices.length > 1;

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
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onAdd={() => addAgeType(roomIndex)}
          onRemove={removeAgeType}
          onUpdatePrice={updateAgeTypePrice}
          onUpdateSelection={updateAgeTypeSelection}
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
          roomPricing={roomPricing}
          ageTypes={ageTypes}
          onRemove={removeAgeType}
          onUpdatePrice={updateAgeTypePrice}
          onUpdateSelection={updateAgeTypeSelection}
          getAgeTypeLabel={getAgeTypeLabel}
          showAddButton={false}
          canRemove={canRemove}
        />
      </div>

      {/* Section 3: Enfants en dehors de la chambre des parents - n'afficher que s'il y a des éléments */}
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
            roomPricing={roomPricing}
            ageTypes={ageTypes}
            onRemove={removeAgeType}
            onUpdatePrice={updateAgeTypePrice}
            onUpdateSelection={updateAgeTypeSelection}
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
            Tarification de la chambre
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
                    updateBasePrice(room.id, value);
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
                    updateMinimumPrice(room.id, value);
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

export default RoomPricingSimple;

// Composant séparé pour une carte de chambre
interface RoomCardProps {
  room: { id: string; name: string; adults?: number; children?: number };
  roomPricing?: RoomPricing;
  isInitialized: boolean;
  ageTypes: AgeTypeFormData[];
  control: Control<FieldValues>;
  roomsPricing: RoomPricing[];
  onInitialize: (roomId: string) => void;
  onRemove: (roomId: string) => void;
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number) => void;
  removeAgeType: (roomIndex: number, ageTypeIndex: number) => void;
  updateAgeTypePrice: (
    roomIndex: number,
    ageTypeIndex: number,
    price: number
  ) => void;
  updateAgeTypeSelection: (
    roomIndex: number,
    ageTypeIndex: number,
    ageTypeId: string
  ) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

const RoomCard: React.FC<RoomCardProps> = ({
  room,
  roomPricing,
  isInitialized,
  ageTypes,
  control,
  roomsPricing,
  onInitialize,
  onRemove,
  updateBasePrice,
  updateMinimumPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  updateAgeTypeSelection,
  getAgeTypeLabel,
  organizeAgeTypes,
}) => {
  const roomTitle = `Chambre ${room.name} (${room.adults || 0} adulte${
    (room.adults || 0) > 1 ? "s" : ""
  }, ${room.children || 0} enfant${(room.children || 0) > 1 ? "s" : ""})`;

  return (
    <BlockTitle
      title={roomTitle}
      classNames={{
        title: "text-lg text-white font-bold",
      }}
    >
      <div className="flex justify-between items-start mb-4">
        {isInitialized && roomPricing && (
          <RoomPricingCard
            room={room}
            roomPricing={roomPricing}
            ageTypes={ageTypes}
            control={control}
            roomsPricing={roomsPricing}
            updateBasePrice={updateBasePrice}
            updateMinimumPrice={updateMinimumPrice}
            addAgeType={addAgeType}
            removeAgeType={removeAgeType}
            updateAgeTypePrice={updateAgeTypePrice}
            updateAgeTypeSelection={updateAgeTypeSelection}
            getAgeTypeLabel={getAgeTypeLabel}
            organizeAgeTypes={organizeAgeTypes}
          />
        )}
        {isInitialized ? (
          <Button
            variant="transparent"
            size="sm"
            onClick={() => onRemove(room.id)}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => onInitialize(room.id)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Configurer
          </Button>
        )}
      </div>
    </BlockTitle>
  );
};
