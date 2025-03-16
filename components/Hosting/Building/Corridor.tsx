"use client";

import { useFormContext, useFieldArray, useWatch } from "react-hook-form";
import { Building } from "@/types/building";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { Trash } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { useEffect } from "react";
import { useRoomNumberDuplicateChecker } from "./useRoomNumberDuplicateChecker";

const formColor = "bg-secondary after:bg-secondary";

interface CorridorProps {
  floorIndex: number;
  corridorIndex: number;
  removeCorridor: (index: number) => void;
}

/**
 * Composant pour gérer l'affichage d'un côté du couloir.
 */
interface CorridorSideFormProps {
  basePath: string;
  register: any;
  errors?: any;
}

const CorridorSideForm = ({
  basePath,
  register,
  errors,
}: CorridorSideFormProps) => {
  return (
    <div className="p-2 border flex flex-wrap gap-2 rounded mb-2">
      {InputAndSelectBlock(basePath).map((block) => (
        <LabelBlock
          className={{
            label: `${formColor} text-sm pr-3`,
            content: `text-sm ${block.className || ""}`,
          }}
          key={block.name}
          error={errors?.[block.name]?.message}
          label={block.label}
        >
          {block.type === "select" ? (
            <Select
              className="w-fit bg-white border rounded-md"
              options={block.options}
              {...register(`${basePath}.${block.name}`)}
            />
          ) : (
            <input
              type={block.type}
              className={twMerge(
                "w-fit outline-none rounded-md px-2 py-1",
                block.type === "number" ? "max-w-[60px]" : "w-[7rem]",
                block?.className || ""
              )}
              placeholder={block.placeholder}
              {...register(`${basePath}.${block.name}`, {
                valueAsNumber: block.type === "number",
              })}
            />
          )}
        </LabelBlock>
      ))}
    </div>
  );
};

const Corridor = ({
  floorIndex,
  corridorIndex,
  removeCorridor,
}: CorridorProps) => {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<Building>();

  const corridorPath = `floors.${floorIndex}.corridors.${corridorIndex}`;

  // Récupérer la liste des sides dans le couloir
  const {
    fields: corridorSides,
    append,
    remove,
  } = useFieldArray({
    control,
    name: `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides`,
  });

  const corridorError =
    errors?.floors?.[floorIndex]?.corridors?.[corridorIndex];

  // Utiliser le hook personnalisé de vérification des doublons
  const { checkDuplicateRoomNumbers } = useRoomNumberDuplicateChecker();

  // Surveiller les changements dans ce couloir spécifique pour déclencher la vérification
  const currentCorridorSides = useWatch({
    name: `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides`,
  });

  // Vérifier les doublons à chaque changement de ce couloir spécifique
  useEffect(() => {
    if (currentCorridorSides) {
      checkDuplicateRoomNumbers();
    }
  }, [currentCorridorSides, checkDuplicateRoomNumbers]);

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
      {corridorError &&
        typeof corridorError === "object" &&
        "message" in corridorError && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {corridorError.message as string}
          </div>
        )}

      <div className="flex  gap-4">
        {corridorSides.map((side, index) => {
          const sidePath = `${corridorPath}.corridorSides.${index}`;
          const sideErrors = corridorError?.corridorSides?.[index];
          return (
            <div key={side.id} className="relative">
              <div className="flex justify-between items-center">
                <h4 className="text-lg font-semibold">Côté {index + 1}</h4>
                {corridorSides.length > 1 && (
                  <Button
                    type="button"
                    variant="transparent"
                    onClick={() => remove(index)}
                    title="Supprimer ce côté"
                  >
                    <Trash className="w-4 h-4 text-red-500" />
                  </Button>
                )}
              </div>
              <CorridorSideForm
                basePath={sidePath}
                register={register}
                errors={sideErrors}
              />
            </div>
          );
        })}
      </div>
    </BlockTitle>
  );
};

export default Corridor;

const InputAndSelectBlock = (corridorSide: string = "left") => [
  {
    label: "Côté",
    name: "side",
    type: "select",
    options: [
      { label: "Gauche", value: "left" },
      { label: "Droit", value: "right" },
      { label: "N/A", value: "na" },
    ],
    value: corridorSide,
  },
  {
    label: "Type",
    name: "type",
    type: "select",
    options: [
      { label: "Suivis", value: "following" },
      { label: "Pair", value: "even" },
      { label: "Impair", value: "odd" },
    ],
    value: "following",
  },
  {
    label: "Du N°",
    name: "fromRoom",
    type: "number",
    placeholder: "1",
  },
  {
    label: "au N°",
    name: "toRoom",
    type: "number",
    placeholder: "12",
  },
  {
    label: "Vue",
    name: "view",
    type: "text",
    className: "w-full",
    placeholder: "Mer, Jardin, Piscine",
  },
];
