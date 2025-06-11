import React from "react";
import Image from "next/image";
import { Controller } from "react-hook-form";
import { Trash2 } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import { useRoomPricing, RoomPricing } from "@/hooks/useRoomPricing";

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
    updateAdultsCount,
    updateAdultPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    removeRoom,
    getAgeTypeLabel,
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
                  updateAdultsCount={updateAdultsCount}
                  updateAdultPrice={updateAdultPrice}
                  addAgeType={addAgeType}
                  removeAgeType={removeAgeType}
                  updateAgeTypePrice={updateAgeTypePrice}
                  getAgeTypeLabel={getAgeTypeLabel}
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
  ageTypes: any[];
  control: any;
  roomsPricing: RoomPricing[];
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  updateAdultsCount: (roomId: string, count: number) => void;
  updateAdultPrice: (roomId: string, adultIndex: number, price: number) => void;
  addAgeType: (roomId: string, ageTypeId: string) => void;
  removeAgeType: (roomId: string, index: number) => void;
  updateAgeTypePrice: (roomId: string, index: number, price: number) => void;
  getAgeTypeLabel: (ageType: any, position: number) => string;
}

const RoomPricingCard: React.FC<RoomPricingCardProps> = ({
  room,
  roomPricing,
  ageTypes,
  control,
  roomsPricing,
  updateBasePrice,
  updateMinimumPrice,
  updateAdultsCount,
  updateAdultPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  getAgeTypeLabel,
}) => {
  const roomIndex = roomsPricing.findIndex((rp) => rp.roomId === room.id);

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-medium text-gray-900 mb-3">
          Prix des Adultes
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {roomPricing.adultPrices.map((_, adultIndex) => (
            <LabelBlock
              key={adultIndex}
              label={`Adulte ${adultIndex + 1}`}
              className={{ containerOuter: "w-full" }}
            >
              <Controller
                name={`roomsPricing.${roomIndex}.adultPrices.${adultIndex}.price`}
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
                      updateAdultPrice(room.id, adultIndex, value);
                    }}
                    className="w-full px-2 py-1"
                  />
                )}
              />
            </LabelBlock>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

        <LabelBlock label="Nb adultes" className={{ containerOuter: "w-full" }}>
          <Controller
            name={`roomsPricing.${roomIndex}.adultsCount`}
            control={control}
            render={({ field }) => (
              <Input
                type="number"
                min="1"
                max="10"
                value={field.value || 2}
                onChange={(e) => {
                  const value = parseInt(e.target.value) || 2;
                  field.onChange(value);
                  updateAdultsCount(room.id, value);
                }}
                className="w-full px-2 py-1"
              />
            )}
          />
        </LabelBlock>
      </div>

      {/* Troisième ligne : Types d'âge supplémentaires en horizontal */}
      {roomPricing.additionalAgeTypes.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            Types d'âge supplémentaires
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roomPricing.additionalAgeTypes.map(
              (ageTypePrice, ageTypeIndex) => {
                const ageType = ageTypes.find(
                  (at) => at.id === ageTypePrice.ageTypeId
                );
                if (!ageType) return null;

                return (
                  <div key={ageTypeIndex} className="flex items-center gap-2">
                    <div className="flex-1">
                      <LabelBlock
                        label={getAgeTypeLabel(ageType, ageTypePrice.position)}
                        className={{ containerOuter: "w-full" }}
                      >
                        <Controller
                          name={`roomsPricing.${roomIndex}.additionalAgeTypes.${ageTypeIndex}.price`}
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
                                updateAgeTypePrice(
                                  room.id,
                                  ageTypeIndex,
                                  value
                                );
                              }}
                              className="w-full px-2 py-1"
                            />
                          )}
                        />
                      </LabelBlock>
                    </div>
                    <Button
                      type="button"
                      variant="transparent"
                      size="sm"
                      onClick={() => removeAgeType(room.id, ageTypeIndex)}
                      className="text-red-600 hover:text-red-700 p-1 flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* Quatrième ligne : Boutons d'ajout de types d'âge */}
      <div>
        <h5 className="text-sm font-medium text-gray-700 mb-3">
          Ajouter un type d'âge:
        </h5>
        <div className="flex flex-wrap gap-2">
          {ageTypes.map((ageType) => (
            <Button
              key={ageType.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addAgeType(room.id, ageType.id)}
              className="text-xs px-2 py-1 h-auto flex items-center gap-1"
            >
              <Image
                src="/svgs/icons/plus.svg"
                alt="Ajouter"
                width={12}
                height={12}
                className="w-3 h-3"
              />
              {ageType.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RoomPricingSimple;
