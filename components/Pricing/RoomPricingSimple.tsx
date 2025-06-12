import React from "react";
import Image from "next/image";
import { Controller, Control, FieldValues } from "react-hook-form";
import { Trash2 } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import SelectBlock from "@/components/Form/SelectBlock";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { AgeTypeFormData, RoomPricing } from "@/types/hostingRestoration";

interface OrganizedAgeTypes {
  regularTypes: AgeTypeWithIndex[];
  outsideParentRoomTypes: AgeTypeWithIndex[];
}

interface AgeTypeWithIndex {
  ageTypePrice: {
    ageTypeId: string;
    price: number;
  };
  index: number;
  ageType?: AgeTypeFormData;
}

interface RoomPricingSimpleProps {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
}

const RoomPricingSimple: React.FC<RoomPricingSimpleProps> = ({
  hostingId,
  periodId,
  subPeriodId,
}) => {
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

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">
          Pricing des Chambres
        </h2>
        {roomsPricing.length > 0 && (
          <Button
            type="button"
            onClick={handleSubmit(onSubmit, (error) => {
              console.log("error", error);
            })}
            className="bg-green-600 hover:bg-green-700"
          >
            Sauvegarder tout
          </Button>
        )}
      </div>

      {/* Liste des chambres disponibles */}
      <div className="grid grid-cols-1 gap-4">
        {rooms.map((room) => {
          const roomPricing = roomsPricing.find((rp) => rp.roomId === room.id);
          const isInitialized = !!roomPricing;

          return (
            <BlockTitle
              key={room.id}
              title={room.name}
              classNames={{
                title: "text-lg text-white font-bold",
              }}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  {room.maxOccupancy && (
                    <p className="text-sm text-gray-500">
                      Max: {room.maxOccupancy} personnes
                    </p>
                  )}
                </div>
                {isInitialized ? (
                  <Button
                    type="button"
                    variant="transparent"
                    size="sm"
                    onClick={() => removeRoom(room.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => initializeRoomPricing(room.id)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Configurer
                  </Button>
                )}
              </div>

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
            </BlockTitle>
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
  const { regularTypes, outsideParentRoomTypes } =
    organizeAgeTypes(roomPricing);

  // Préparer les options pour le SelectBlock avec positions
  const getOptionsWithPositions = (
    selectedAgeTypeId: string,
    currentIndex: number
  ) => {
    return ageTypes.map((ageType) => ({
      value: ageType.id,
      label:
        selectedAgeTypeId === ageType.id
          ? getAgeTypeLabel(ageType, roomPricing, currentIndex)
          : ageType.label,
    }));
  };

  const renderAgeTypeField = (item: AgeTypeWithIndex) => {
    const { ageTypePrice, index, ageType } = item;
    const optionsWithPositions = getOptionsWithPositions(
      ageTypePrice.ageTypeId,
      index
    );

    return (
      <div key={`agetype-${index}`} className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <SelectBlock
            value={ageTypePrice.ageTypeId}
            onChange={(e) => {
              console.log("onChange", roomIndex, index, e.target.value);

              updateAgeTypeSelection(roomIndex, index, e.target.value);
            }}
            options={optionsWithPositions}
            className={{
              container: "w-full",
              select: "bg-transparent [&>option]:text-black-500",
              label:
                ageType?.outsideParentRoom &&
                (ageType?.baseType === "enfant" ||
                  ageType?.baseType === "adolescent")
                  ? "bg-orange-600 after:bg-orange-600"
                  : undefined,
            }}
          >
            <div className="flex items-center w-full space-x-2">
              <Controller
                name={`roomsPricing.${roomIndex}.ageTypePrices.${index}.price`}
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
                      updateAgeTypePrice(roomIndex, index, value);
                    }}
                    className="flex-grow py-2 px-3 outline-none"
                    placeholder="Prix"
                  />
                )}
              />
            </div>
          </SelectBlock>
        </div>

        {/* Bouton supprimer */}
        {roomPricing.ageTypePrices.length > 1 && (
          <Button
            type="button"
            variant="transparent"
            size="sm"
            onClick={() => removeAgeType(roomIndex, index)}
            className="text-red-600 hover:text-red-700 p-1 flex-shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Types d'âge réguliers (flex wrap layout) */}
      {regularTypes.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            Types d'âge et prix
          </h4>
          <div className="flex flex-wrap gap-4 items-start">
            {regularTypes.map((item: AgeTypeWithIndex) =>
              renderAgeTypeField(item)
            )}

            {/* Bouton ajouter toujours à droite des champs réguliers */}
            <div className="flex items-center">
              <Button
                type="button"
                variant="transparent"
                size="sm"
                onClick={() => addAgeType(roomIndex)}
                className="text-blue-600 hover:text-blue-700 p-1 flex-shrink-0"
              >
                <Image
                  src="/svgs/icons/plus.svg"
                  alt="Ajouter"
                  width={20}
                  height={20}
                  className="w-5 h-5"
                />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Types d'âge outsideParentRoom (en dessous, en colonne) */}
      {outsideParentRoomTypes.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            Enfants/Adolescents remplaçant les adultes
          </h4>
          <div className="space-y-2">
            {outsideParentRoomTypes.map((item) => renderAgeTypeField(item))}
          </div>
        </div>
      )}

      {/* Si aucun champ n'existe encore, afficher le bouton d'ajout */}
      {roomPricing.ageTypePrices.length === 0 && (
        <div className="flex items-center justify-center p-4">
          <Button
            type="button"
            onClick={() => addAgeType(roomIndex)}
            className="bg-blue-500 text-white px-4 py-2 rounded flex items-center"
          >
            <Image
              src="/svgs/icons/plus.svg"
              alt="Ajouter"
              width={16}
              height={16}
              className="w-4 h-4 mr-2"
            />
            Ajouter un type d'âge
          </Button>
        </div>
      )}

      {/* Prix de base et minimum */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                className="w-full px-2 py-1"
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
                className="w-full px-2 py-1"
              />
            )}
          />
        </LabelBlock>
      </div>
    </div>
  );
};

export default RoomPricingSimple;
