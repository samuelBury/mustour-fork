"use client";

import { useFormContext } from "react-hook-form";
import { Building } from "@/types/building";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import { twMerge } from "tailwind-merge";
import Button from "@/components/Button";
import { Trash } from "lucide-react";
const formColor = "bg-secondary after:bg-secondary";

interface CorridorProps {
  floorIndex: number;
  corridorIndex: number;
  removeCorridor: (index: number) => void;
}

// Fonction pour convertir en nombre
const convertToNumber = (value: string) => {
  if (value === "" || value === undefined || value === null) return undefined;
  return Number(value);
};

const Corridor = ({
  floorIndex,
  corridorIndex,
  removeCorridor,
}: CorridorProps) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<Building>();

  const corridorPath = `floors.${floorIndex}.corridors.${corridorIndex}`;

  // Récupérer les valeurs actuelles pour les afficher
  const corridorData = watch(`floors.${floorIndex}.corridors.${corridorIndex}`);
  const leftSide = corridorData?.leftSide || {};
  const rightSide = corridorData?.rightSide || {};

  // Fonction pour gérer le changement de valeur dans un select
  const handleSelectChange =
    (side: "leftSide" | "rightSide", field: string) =>
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setValue(`${corridorPath}.${side}.${field}` as any, e.target.value);
    };

  console.log(
    "corridor",
    errors?.floors?.[floorIndex]?.corridors?.[corridorIndex]
  );

  return (
    <BlockTitle
      title={`Couloir ${corridorIndex + 1}`}
      color="#5FA8D3"
      defaultFolded={true}
      classNames={{
        title: "text-md text-white",
        content: "p-4",
      }}
      actionButton={
        <Button
          type="button"
          variant="transparent"
          onClick={() => removeCorridor(corridorIndex)}
        >
          <Trash className="w-4 h-4 text-red-500" />
        </Button>
      }
    >
      <div className="flex flex-wrap gap-4">
        <div className="flex-1 h-fit bg-lightGray2 rounded-md p-2 flex flex-wrap gap-4">
          {InputAndSelectBlock().map((block) => (
            <LabelBlock
              key={block.label}
              label={block.label}
              error={
                errors?.floors?.[floorIndex]?.corridors?.[corridorIndex]
                  ?.leftSide?.[block.name]?.message
              }
              className={{
                label: `${formColor} text-sm pr-3`,
                content: `text-sm ${block.className}`,
              }}
            >
              {block.type === "select" ? (
                <Select
                  className="w-fit bg-white border border-black-500 rounded-md"
                  options={block.options}
                  value={block.value}
                  onChange={handleSelectChange(
                    "leftSide",
                    getFieldName(block.label)
                  )}
                />
              ) : (
                <input
                  type={block.type}
                  className="w-fit max-w-[40px] outline-none rounded-md"
                  placeholder={block.placeholder || ""}
                  {...register(
                    `${corridorPath}.leftSide.${getFieldName(
                      block.label
                    )}` as any,
                    {
                      setValueAs:
                        block.type === "number" ? convertToNumber : undefined,
                    }
                  )}
                />
              )}
            </LabelBlock>
          ))}
        </div>

        {/* Côté Droit */}
        <div className="flex-1 bg-lightGray2 h-fit p-2 rounded-md flex flex-wrap gap-4 items-center">
          {InputAndSelectBlock("right").map((block) => (
            <LabelBlock
              key={block.label}
              label={block.label}
              error={
                errors?.floors?.[floorIndex]?.corridors?.[corridorIndex]
                  ?.rightSide?.[block.name]?.message
              }
              className={{
                label: `${formColor} text-sm pr-3`,
                content: `text-sm ${block.className}`,
              }}
            >
              {block.type === "select" ? (
                <Select
                  className="w-fit bg-white border border-black-500 rounded-md"
                  options={block.options}
                  value={
                    block.label === "Côté"
                      ? "right"
                      : rightSide[getFieldName(block.label)]
                  }
                  onChange={handleSelectChange(
                    "rightSide",
                    getFieldName(block.label)
                  )}
                />
              ) : (
                <input
                  type={block.type}
                  className={twMerge(
                    "w-fit max-w-[40px] outline-none rounded-md",
                    block?.className
                  )}
                  placeholder={block.placeholder || ""}
                  {...register(
                    `${corridorPath}.rightSide.${getFieldName(
                      block.label
                    )}` as any,
                    {
                      setValueAs:
                        block.type === "number" ? convertToNumber : undefined,
                    }
                  )}
                />
              )}
            </LabelBlock>
          ))}
        </div>
      </div>
    </BlockTitle>
  );
};

// Fonction pour convertir le label en nom de champ
const getFieldName = (label: string): string => {
  switch (label) {
    case "Côté":
      return "side";
    case "Type":
      return "type";
    case "Du N°":
      return "fromRoom";
    case "au N°":
      return "toRoom";
    case "Vue":
      return "view";
    default:
      return label.toLowerCase();
  }
};

export default Corridor;

const InputAndSelectBlock = (corridorPath: string = "left") => [
  {
    label: "Côté",
    type: "select",
    name: "side",
    options: [
      { label: "Gauche", value: "left" },
      { label: "Droit", value: "right" },
      { label: "N/A", value: "na" },
    ],
    value: corridorPath,
  },
  {
    label: "Type",
    type: "select",
    name: "type",
    options: [
      { label: "Suivis", value: "follow" },
      { label: "Pair", value: "even" },
      { label: "Impair", value: "odd" },
    ],
    value: "follow",
  },
  {
    label: "Du N°",
    type: "number",
    name: "fromRoom",
    placeholder: "1",
  },
  {
    label: "au N°",
    type: "number",
    name: "toRoom",
    placeholder: "12",
  },
  {
    label: "Vue",
    type: "text",
    className: "w-[7rem]",
    placeholder: "Mer, Jardin, Piscine",
    name: "view",
  },
];
