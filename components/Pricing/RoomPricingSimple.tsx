import React, { useState } from "react";
import Image from "next/image";
import { Controller, Control, FieldValues } from "react-hook-form";
import { Trash2 } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import SelectBlock from "@/components/Form/SelectBlock";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import {
  AgeTypeFormData,
  RoomPricing,
  RoomPricingFormData,
} from "@/types/hostingRestoration";

interface OrganizedAgeTypes {
  adultTypes: AgeTypeWithIndex[];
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
  periodName?: string;
}

const RoomPricingSimple: React.FC<RoomPricingSimpleProps> = ({
  hostingId,
  periodId,
  subPeriodId,
  periodName,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  const handleSave = async (data: RoomPricingFormData) => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await onSubmit(data);
      setSuccess("Tarification sauvegardée avec succès");
    } catch (err) {
      setError(err.message || "Erreur lors de la sauvegarde");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveRoom = async (roomId: string) => {
    setError(null);
    setSuccess(null);

    try {
      await removeRoom(roomId);
      setSuccess("Configuration de la chambre supprimée");
    } catch (err) {
      setError(err.message || "Erreur lors de la suppression");
    }
  };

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
          Tarification des chambres - période : {periodName}
        </h2>
        {roomsPricing.length > 0 && (
          <Button
            type="button"
            onClick={handleSubmit(handleSave, (validationErrors) => {
              console.error("Erreurs de validation:", validationErrors);
              setError("Veuillez corriger les erreurs dans le formulaire");
            })}
            disabled={isSaving}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            {isSaving ? "Sauvegarde..." : "Sauvegarder tout"}
          </Button>
        )}
      </div>

      {/* Messages d'erreur et de succès */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Liste des chambres disponibles */}
      <div className="grid grid-cols-1 gap-4">
        {rooms.map((room) => {
          const roomPricing = roomsPricing.find((rp) => rp.roomId === room.id);
          const isInitialized = !!roomPricing;
          return (
            <BlockTitle
              key={room.id}
              title={`Chambre ${room.name} (${room.adults || 0} adulte${
                (room.adults || 0) > 1 ? "s" : ""
              }, ${room.children || 0} enfant${
                (room.children || 0) > 1 ? "s" : ""
              })`}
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
                    onClick={() => handleRemoveRoom(room.id)}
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
  const { adultTypes, regularTypes, outsideParentRoomTypes } =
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

  const renderAgeTypeField = (item: AgeTypeWithIndex, isAdult = false) => {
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
                  : isAdult
                  ? "bg-blue-600 after:bg-blue-600"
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
                    className={`w-24 py-2 px-3 outline-none ${
                      isAdult ? "bg-blue-50" : ""
                    }`}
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
      {/* Types d'âge adultes */}
      {adultTypes.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">Adultes</h4>
          <div className="flex flex-wrap gap-4 items-start">
            {adultTypes.map((item: AgeTypeWithIndex) =>
              renderAgeTypeField(item, true)
            )}

            {/* Bouton ajouter pour les adultes */}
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

      {/* Types d'âge réguliers (autres que adultes) */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 mb-3">
          Autres types d'âge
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
                className="w-24 px-2 py-1"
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
                className="w-24 px-2 py-1"
              />
            )}
          />
        </LabelBlock>
      </div>
    </div>
  );
};

export default RoomPricingSimple;
