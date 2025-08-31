import React, { useCallback, useState } from "react";
import Image from "next/image";
import { Controller } from "react-hook-form";
import { Trash2 } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import {
  AgeTypeFieldProps,
  AddButtonProps,
  AgeTypeSectionProps,
  MessageDisplayProps,
  AgeTypeFormData,
  isChild,
} from "@/types/hostingPricing";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";

export const AgeTypeField: React.FC<AgeTypeFieldProps> = ({
  item,
  isAdult = false,
  roomIndex,
  control,
  roomPricing,
  ageTypes,
  onRemove,
  onUpdatePrice,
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
      <LabelBlock
        label={
          optionsWithPositions.find(
            (opt) => opt.value === ageTypePrice.ageTypeId
          )?.label || ""
        }
        className={{
          container: "w-full",
          label: isOutsideParentRoom
            ? "bg-orange-600 after:bg-orange-600"
            : isAdult
            ? "bg-blue-600 after:bg-blue-600"
            : undefined,
          content: "p-0",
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
      </LabelBlock>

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

export const AddButton: React.FC<AddButtonProps> = ({
  position,
  onAdd,
  ageTypes,
  isRelatedAgeType,
}) => {
  const [showSelector, setShowSelector] = useState(false);

  const handleSelect = (ageTypeId: string) => {
    onAdd(ageTypeId, position);
    setShowSelector(false);
  };

  const filteredAgeTypes = isRelatedAgeType
    ? ageTypes.filter((ageType) => isChild(ageType))
    : ageTypes;

  const options = filteredAgeTypes.map((ageType: AgeTypeFormData) => ({
    value: ageType.id,
    label: `${ageType.label} (${ageType.minAge} - ${ageType.maxAge} ans) ${
      ageType.outsideParentRoom ? "(Hors chambre parent)" : ""
    }`,
  }));

  if (showSelector) {
    return (
      <div className="flex flex-col space-y-2 p-3 border border-gray-300 rounded-lg bg-white shadow-sm min-w-[200px]">
        <p className="text-sm font-medium text-gray-700 mb-2">
          Choisir un type d'âge :
        </p>
        <Select
          options={[
            { label: "Choisir un type de personne", value: "" },
            ...options,
          ]}
          onChange={(e) => handleSelect(e.target.value)}
          value=""
          className="border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="button"
          onClick={() => setShowSelector(false)}
          className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border-t pt-2"
        >
          Annuler
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShowSelector(true)}
      className="flex items-center justify-center w-12 h-12 hover:scale-105 transition-transform duration-200"
      title="Ajouter un type d'âge"
    >
      {isRelatedAgeType ? (
        <span className="text-sm text-gray-500">
          <Image
            src={"/images/icones/duplicate.png"}
            alt="Ajouter un type d'âge"
            width={16}
            height={16}
            className="w-4 h-4"
          />
        </span>
      ) : (
        <Image
          src={"/svgs/icons/plus.svg"}
          alt="Ajouter un type d'âge"
          width={48}
          height={48}
          className="w-12 h-12"
        />
      )}
    </button>
  );
};

export const AgeTypeSection: React.FC<AgeTypeSectionProps> = ({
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
  getAgeTypeLabel,
  getAgeTypePosition,
  isAdult = false,
  canRemove,
}) => {
  const getEmptyMessage = () => {
    if (isAdult) {
      return "Aucun adulte ajouté. Cliquez sur le bouton + pour ajouter un adulte.";
    }
    if (showAddButton) {
      return "Aucun enfant ajouté dans cette section. Cliquez sur le bouton + pour ajouter un enfant.";
    }
    return "Aucun enfant ajouté dans cette section. Les enfants sont ajoutés depuis la section Adultes.";
  };

  const groupItemsByPosition = useCallback(() => {
    if (isAdult || !getAgeTypePosition) return { ungrouped: items };

    const grouped: { [position: number]: typeof items } = {};
    const ungrouped: typeof items = [];

    items.forEach((item) => {
      if (item.ageType && isChild(item.ageType)) {
        const position = getAgeTypePosition(
          item.ageType.id,
          roomPricing,
          item.index
        );
        if (!grouped[position]) {
          grouped[position] = [];
        }
        grouped[position].push(item);
      } else {
        ungrouped.push(item);
      }
    });

    return { grouped, ungrouped };
  }, [items, isAdult, getAgeTypePosition, roomPricing]);

  const getChildGroupLabel = (position: number) => {
    if (position === 1) {
      return "1er enfant";
    }
    return `${position}ème enfant`;
  };

  return (
    <div>
      <div className="flex flex-wrap gap-4 items-start">
        {items.length > 0 ? (
          (() => {
            const { grouped, ungrouped } = groupItemsByPosition();

            return (
              <>
                {/* Affichage des items non-enfants ou sans regroupement */}
                {ungrouped?.map((item) => (
                  <React.Fragment key={item.index}>
                    <AgeTypeField
                      item={item}
                      isAdult={isAdult}
                      roomIndex={roomIndex}
                      control={control}
                      roomPricing={roomPricing}
                      ageTypes={ageTypes}
                      onRemove={onRemove}
                      onUpdatePrice={onUpdatePrice}
                      getAgeTypeLabel={getAgeTypeLabel}
                      canRemove={canRemove}
                    />
                    <AddButton
                      position={item.ageTypePrice.position}
                      isRelatedAgeType
                      onAdd={onAdd}
                      ageTypes={ageTypes}
                    />
                  </React.Fragment>
                ))}

                {/* Affichage des blocs regroupés par position pour les enfants */}
                {grouped &&
                  Object.entries(grouped).map(([position, groupItems]) => (
                    <div
                      key={`group-${position}`}
                      className="border-2 border-dashed border-gray-300 rounded-lg p-3 bg-gray-50"
                    >
                      <h5 className="text-xs font-medium text-gray-600 mb-2 text-center">
                        {getChildGroupLabel(parseInt(position))}
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {groupItems.map((item) => (
                          <React.Fragment key={item.index}>
                            <AgeTypeField
                              item={item}
                              isAdult={false}
                              roomIndex={roomIndex}
                              control={control}
                              roomPricing={roomPricing}
                              ageTypes={ageTypes}
                              onRemove={onRemove}
                              onUpdatePrice={onUpdatePrice}
                              getAgeTypeLabel={getAgeTypeLabel}
                              canRemove={canRemove}
                            />
                            <AddButton
                              position={item.ageTypePrice.position}
                              isRelatedAgeType
                              onAdd={onAdd}
                              ageTypes={ageTypes}
                            />
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
              </>
            );
          })()
        ) : (
          <div className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
            <p className="text-gray-500 text-sm mb-2">{getEmptyMessage()}</p>
          </div>
        )}

        {showAddButton && onAdd && !isVertical && (
          <AddButton onAdd={onAdd} ageTypes={ageTypes} />
        )}
      </div>
    </div>
  );
};

export const MessageDisplay = React.forwardRef<
  HTMLDivElement,
  MessageDisplayProps
>(({ message }, ref) => {
  if (!message) return null;

  return (
    <div
      ref={ref}
      className={`border px-4 py-3 rounded ${
        message.type === "error"
          ? "bg-red-50 border-red-200 text-red-700"
          : "bg-green-50 border-green-200 text-green-700"
      }`}
    >
      {message.text}
    </div>
  );
});

MessageDisplay.displayName = "MessageDisplay";
