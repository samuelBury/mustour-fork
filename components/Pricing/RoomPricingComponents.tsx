import React, { useCallback } from "react";
import Image from "next/image";
import { Controller, Control, FieldValues } from "react-hook-form";
import { Trash2 } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import SelectBlock from "@/components/Form/SelectBlock";
import { AgeTypeFormData, RoomPricing } from "@/types/hostingRestoration";

export interface AgeTypeWithIndex {
  ageTypePrice: {
    ageTypeId: string;
    price: number;
  };
  index: number;
  ageType?: AgeTypeFormData;
}

interface AgeTypeFieldProps {
  item: AgeTypeWithIndex;
  isAdult?: boolean;
  roomIndex: number;
  control: Control<FieldValues>;
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onRemove: (roomIndex: number, ageTypeIndex: number) => void;
  onUpdatePrice: (
    roomIndex: number,
    ageTypeIndex: number,
    price: number
  ) => void;
  onUpdateSelection: (
    roomIndex: number,
    ageTypeIndex: number,
    ageTypeId: string
  ) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  canRemove: boolean;
}

export const AgeTypeField: React.FC<AgeTypeFieldProps> = ({
  item,
  isAdult = false,
  roomIndex,
  control,
  roomPricing,
  ageTypes,
  onRemove,
  onUpdatePrice,
  onUpdateSelection,
  getAgeTypeLabel,
  canRemove,
}) => {
  const { ageTypePrice, index, ageType } = item;

  const getOptionsWithPositions = useCallback(
    (selectedAgeTypeId: string, currentIndex: number) => {
      return ageTypes.map((ageType) => ({
        value: ageType.id,
        label:
          selectedAgeTypeId === ageType.id
            ? getAgeTypeLabel(ageType, roomPricing, currentIndex)
            : ageType.label,
      }));
    },
    [ageTypes, getAgeTypeLabel, roomPricing]
  );

  const optionsWithPositions = getOptionsWithPositions(
    ageTypePrice.ageTypeId,
    index
  );

  const isOutsideParentRoom =
    ageType?.outsideParentRoom &&
    (ageType?.baseType === "enfant" || ageType?.baseType === "adolescent");

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0">
        <SelectBlock
          value={ageTypePrice.ageTypeId}
          onChange={(e) => {
            onUpdateSelection(roomIndex, index, e.target.value);
          }}
          options={optionsWithPositions}
          className={{
            container: "w-full",
            select: "bg-transparent [&>option]:text-black-500",
            label: isOutsideParentRoom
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
                    onUpdatePrice(roomIndex, index, value);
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
      {canRemove && (
        <Button
          type="button"
          variant="transparent"
          size="sm"
          onClick={() => onRemove(roomIndex, index)}
          className="text-red-600 hover:text-red-700 p-1 flex-shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
};

interface AddButtonProps {
  onAdd: () => void;
}

export const AddButton: React.FC<AddButtonProps> = ({ onAdd }) => (
  <button
    type="button"
    onClick={onAdd}
    className="flex items-center justify-center w-12 h-12 hover:scale-105 transition-transform duration-200"
    title="Ajouter un type d'âge"
  >
    <Image
      src="/svgs/icons/plus.svg"
      alt="Ajouter un type d'âge"
      width={48}
      height={48}
      className="w-12 h-12"
    />
  </button>
);

interface AgeTypeSectionProps {
  title: string;
  items: AgeTypeWithIndex[];
  isVertical?: boolean;
  showAddButton?: boolean;
  roomIndex: number;
  control: Control<FieldValues>;
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onAdd?: () => void;
  onRemove: (roomIndex: number, ageTypeIndex: number) => void;
  onUpdatePrice: (
    roomIndex: number,
    ageTypeIndex: number,
    price: number
  ) => void;
  onUpdateSelection: (
    roomIndex: number,
    ageTypeIndex: number,
    ageTypeId: string
  ) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  isAdult?: boolean;
  canRemove: boolean;
}

export const AgeTypeSection: React.FC<AgeTypeSectionProps> = ({
  title,
  items,
  isVertical = false,
  showAddButton = false,
  roomIndex,
  control,
  roomPricing,
  ageTypes,
  onAdd,
  onRemove,
  onUpdatePrice,
  onUpdateSelection,
  getAgeTypeLabel,
  isAdult = false,
  canRemove,
}) => {
  const containerClass = isVertical
    ? "space-y-2"
    : "flex flex-wrap gap-4 items-start";

  const getEmptyMessage = () => {
    if (isAdult) {
      return "Aucun adulte ajouté. Cliquez sur le bouton + pour ajouter un adulte.";
    }
    if (showAddButton) {
      return "Aucun enfant ajouté dans cette section. Cliquez sur le bouton + pour ajouter un enfant.";
    }
    return "Aucun enfant ajouté dans cette section. Les enfants sont ajoutés depuis la section Adultes.";
  };

  return (
    <div>
      {/* Afficher le titre seulement s'il n'est pas vide */}
      {title && (
        <h4 className="text-sm font-medium text-gray-900 mb-3">{title}</h4>
      )}

      <div className={containerClass}>
        {items.length > 0 ? (
          items.map((item) => (
            <AgeTypeField
              key={item.index}
              item={item}
              isAdult={isAdult}
              roomIndex={roomIndex}
              control={control}
              roomPricing={roomPricing}
              ageTypes={ageTypes}
              onRemove={onRemove}
              onUpdatePrice={onUpdatePrice}
              onUpdateSelection={onUpdateSelection}
              getAgeTypeLabel={getAgeTypeLabel}
              canRemove={canRemove}
            />
          ))
        ) : (
          <div className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
            <p className="text-gray-500 text-sm mb-2">{getEmptyMessage()}</p>
          </div>
        )}

        {showAddButton && onAdd && !isVertical && <AddButton onAdd={onAdd} />}
      </div>
    </div>
  );
};

interface MessageDisplayProps {
  message: { type: "error" | "success"; text: string } | null;
}

export const MessageDisplay: React.FC<MessageDisplayProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      className={`border px-4 py-3 rounded ${
        message.type === "error"
          ? "bg-red-50 border-red-200 text-red-700"
          : "bg-green-50 border-green-200 text-green-700"
      }`}
    >
      {message.text}
    </div>
  );
};
