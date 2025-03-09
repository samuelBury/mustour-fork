"use client";

import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Building } from "@/types/building";
import Corridor from "./Corridor";
import ConnectingRoomsInput from "./ConnectingRoom";
import { useEffect } from "react";
import BlockTitle from "@/components/BlockTitle";
import { convertToNumber } from "@/utils/format";
import Button from "@/components/Button";
import { Trash } from "lucide-react";

const formColor = "bg-secondary after:bg-secondary";

interface FloorProps {
  floorIndex: number;
  removeFloor: (index: number) => void;
}

const Floor = ({ floorIndex, removeFloor }: FloorProps) => {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<Building>();

  const {
    fields: corridorFields,
    append: appendCorridor,
    remove: removeCorridor,
  } = useFieldArray({
    control,
    name: `floors.${floorIndex}.corridors`,
  });

  const corridorsCount = watch(`floors.${floorIndex}.corridorsCount`) || 0;

  // // Mettre à jour le nombre de couloirs lorsque corridorsCount change
  // useEffect(() => {
  //   const currentCorridorsCount = corridorFields.length;

  //   if (corridorsCount > currentCorridorsCount) {
  //     // Ajouter des couloirs
  //     for (let i = 0; i < corridorsCount - currentCorridorsCount; i++) {
  //       appendCorridor({
  //         leftSide: {
  //           type: "suivis",
  //           fromRoom: undefined,
  //           toRoom: undefined,
  //           view: "",
  //         },
  //         rightSide: {
  //           type: "suivis",
  //           fromRoom: undefined,
  //           toRoom: undefined,
  //           view: "",
  //         },
  //       });
  //     }
  //   } else if (corridorsCount < currentCorridorsCount) {
  //     // Supprimer des couloirs
  //     for (let i = currentCorridorsCount - 1; i >= corridorsCount; i--) {
  //       removeCorridor(i);
  //     }
  //   }
  // }, [corridorsCount, corridorFields.length, appendCorridor, removeCorridor]);

  return (
    <BlockTitle
      title={`Étage ${floorIndex + 1}`}
      color="#1B4965"
      defaultFolded={true}
      forceCanBeFolded={true}
      actionButton={
        <Button
          type="button"
          variant="transparent"
          onClick={() => removeFloor(floorIndex)}
        >
          <Trash className="w-4 h-4 text-red-500" />
        </Button>
      }
      classNames={{
        title: "text-lg text-white",
        content: "p-4",
      }}
    >
      <div className="flex flex-wrap bg-lightGray2 p-2 rounded-md justify-around gap-4 mb-6">
        <LabelBlock
          label="Numéro d'étage"
          error={errors?.floors?.[floorIndex]?.number?.message}
          className={{
            label: `${formColor} text-sm pr-3`,
            content: "text-sm",
          }}
        >
          <input
            className="w-24 outline-none border-none"
            type="number"
            placeholder="8"
            {...register(`floors.${floorIndex}.number`, {
              setValueAs: convertToNumber,
            })}
          />
        </LabelBlock>

        <LabelBlock
          label="Allée"
          className={{
            label: `${formColor} text-sm pr-3`,
            content: "text-sm",
          }}
          error={errors?.floors?.[floorIndex]?.side?.message}
        >
          <Select
            className="w-24 bg-white border border-black-500 rounded-md"
            options={[
              {
                label: "Gauche",
                value: "left",
              },
              {
                label: "Droite",
                value: "right",
              },
            ]}
            {...register(`floors.${floorIndex}.side`)}
          />
        </LabelBlock>

        <LabelBlock
          label="Nombre de chambres par étage"
          className={{
            label: `${formColor} text-sm pr-3`,
            content: "text-sm",
          }}
          error={errors?.floors?.[floorIndex]?.roomsCount?.message}
        >
          <input
            className="w-24 outline-none border-none"
            type="number"
            placeholder="2"
            {...register(`floors.${floorIndex}.roomsCount`, {
              setValueAs: convertToNumber,
            })}
          />
        </LabelBlock>

        <LabelBlock
          label="Nombre de couloirs"
          className={{
            label: `${formColor} text-sm pr-3`,
            content: "text-sm",
          }}
          error={errors?.floors?.[floorIndex]?.corridorsCount?.message}
        >
          <input
            className="w-24 h-full text-center border border-black-500 bg-white rounded-md"
            type="number"
            placeholder="2"
            {...register(`floors.${floorIndex}.corridorsCount`, {
              setValueAs: convertToNumber,
            })}
          />
        </LabelBlock>
      </div>

      <Button
        type="button"
        onClick={() => {
          appendCorridor({
            leftSide: {
              type: "suivis",
              fromRoom: undefined,
              toRoom: undefined,
              view: "",
            },
            rightSide: {
              type: "suivis",
              fromRoom: undefined,
              toRoom: undefined,
              view: "",
            },
          });
        }}
      >
        Ajouter un couloir
      </Button>
      {corridorFields.map((field, corridorIndex) => (
        <Corridor
          removeCorridor={removeCorridor}
          key={field.id}
          floorIndex={floorIndex}
          corridorIndex={corridorIndex}
        />
      ))}

      {/* Chambres communicantes */}
      <ConnectingRoomsInput floorIndex={floorIndex} />
    </BlockTitle>
  );
};

export default Floor;
