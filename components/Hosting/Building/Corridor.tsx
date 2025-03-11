"use client";

import { useFormContext } from "react-hook-form";
import { Building, Corridor as CorridorType } from "@/types/building";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import { twMerge } from "tailwind-merge";
import Button from "@/components/Button";
import { Trash, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";

const formColor = "bg-secondary after:bg-secondary";

interface CorridorProps {
  floorIndex: number;
  corridorIndex: number;
  removeCorridor: (index: number) => void;
}

// Fonction pour convertir en nombre
const convertToNumber = (value: string) => {
  if (value === "" || value === undefined || value === null) return null;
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
    getValues,
  } = useFormContext<Building>();

  const corridorPath = `floors.${floorIndex}.corridors.${corridorIndex}`;

  // États locaux pour gérer la visibilité des deux côtés
  const [isLeftSideVisible, setIsLeftSideVisible] = useState(true);
  const [isRightSideVisible, setIsRightSideVisible] = useState(true);
  const [leftSideSide, setLeftSideSide] = useState<string | null>("pair");
  const [rightSideSide, setRightSideSide] = useState<string | null>("impair");

  useEffect(() => {
    const corridorData = getValues(
      `floors.${floorIndex}.corridors.${corridorIndex}`
    );

    // Initialiser les états de visibilité basés sur les données
    if (corridorData) {
      setIsLeftSideVisible(
        corridorData.leftSide !== null && corridorData.leftSide !== undefined
      );
      setIsRightSideVisible(
        corridorData.rightSide !== null && corridorData.rightSide !== undefined
      );

      if (corridorData.leftSide?.side) {
        setLeftSideSide(corridorData.leftSide.side);
      }

      if (corridorData.rightSide?.side) {
        setRightSideSide(corridorData.rightSide.side);
      }
    }
  }, [getValues, floorIndex, corridorIndex]);

  // Gérer les changements de valeur pour les selects
  const handleSelectChange = (
    e: React.ChangeEvent<HTMLSelectElement>,
    side: "leftSide" | "rightSide",
    field: string
  ) => {
    setValue(`${corridorPath}.${side}.${field}` as any, e.target.value);

    // Mettre à jour l'état local correspondant
    if (side === "leftSide") {
      if (field === "side") setLeftSideSide(e.target.value);
    } else {
      if (field === "side") setRightSideSide(e.target.value);
    }
  };

  // Fonctions pour supprimer un côté
  const removeLeftSide = () => {
    if (isLeftSideVisible && isRightSideVisible) {
      setValue(`${corridorPath}.leftSide` as any, null);
      setIsLeftSideVisible(false);
    }
  };

  const removeRightSide = () => {
    if (isRightSideVisible && isLeftSideVisible) {
      setValue(`${corridorPath}.rightSide` as any, null);
      setIsRightSideVisible(false);
    }
  };

  // Fonctions pour restaurer un côté supprimé
  const restoreLeftSide = () => {
    const defaultLeftSide = {
      firstRoom: 1,
      lastRoom: 1,
      side: "pair",
    };
    setValue(`${corridorPath}.leftSide` as any, defaultLeftSide);
    setIsLeftSideVisible(true);
  };

  const restoreRightSide = () => {
    const defaultRightSide = {
      firstRoom: 2,
      lastRoom: 2,
      side: "impair",
    };
    setValue(`${corridorPath}.rightSide` as any, defaultRightSide);
    setIsRightSideVisible(true);
  };

  // Récupérer les erreurs pour le corridor
  const corridorErrors =
    errors?.floors?.[floorIndex]?.corridors?.[corridorIndex];

  // Récupérer les données actuelles du corridor pour déterminer quels côtés sont visibles
  const currentCorridorData = getValues(
    `floors.${floorIndex}.corridors.${corridorIndex}`
  );
  const shouldShowLeftSide =
    isLeftSideVisible && currentCorridorData?.leftSide !== null;
  const shouldShowRightSide =
    isRightSideVisible && currentCorridorData?.rightSide !== null;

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
      {/* Erreur générale pour le corridor */}
      {corridorErrors &&
        typeof corridorErrors === "object" &&
        "message" in corridorErrors && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {corridorErrors.message as string}
          </div>
        )}

      <div className="flex flex-wrap gap-4">
        {/* Côté Gauche */}
        {shouldShowLeftSide ? (
          <div className="flex-1 h-fit bg-lightGray2 rounded-md p-2 flex flex-wrap gap-4">
            <div className="w-full flex justify-between items-center">
              <h4 className="font-semibold text-gray-700">Côté Gauche</h4>
              {isRightSideVisible && (
                <Button
                  type="button"
                  variant="transparent"
                  onClick={removeLeftSide}
                  className="text-red-500 hover:text-red-700"
                  title="Supprimer ce côté"
                >
                  <EyeOff size={16} />
                </Button>
              )}
            </div>

            {corridorErrors?.leftSide &&
              typeof corridorErrors.leftSide === "object" &&
              "message" in corridorErrors.leftSide && (
                <div className="w-full p-2 bg-red-100 text-red-700 text-sm rounded">
                  {corridorErrors.leftSide.message as string}
                </div>
              )}

            {InputAndSelectBlock("left").map((block) => (
              <LabelBlock
                key={block.label}
                label={block.label}
                error={
                  corridorErrors?.leftSide && block.name
                    ? (corridorErrors.leftSide as any)[block.name]?.message
                    : undefined
                }
                className={{
                  label: `${formColor} text-sm pr-3`,
                  content: `text-sm ${block.className || ""}`,
                }}
              >
                {block.type === "select" ? (
                  <Select
                    className="w-fit bg-white border border-black-500 rounded-md"
                    options={block.options}
                    value={
                      block.name === "side"
                        ? leftSideSide
                        : block.name === "type"
                        ? leftSideSide
                        : undefined
                    }
                    {...register(
                      `${corridorPath}.leftSide.${block.name}` as any
                    )}
                    onChange={(e) =>
                      handleSelectChange(e, "leftSide", block.name)
                    }
                  />
                ) : (
                  <input
                    type={block.type}
                    className={twMerge(
                      "w-fit outline-none rounded-md px-2 py-1",
                      block.type === "number" ? "max-w-[60px]" : "w-[7rem]",
                      block?.className || ""
                    )}
                    placeholder={block.placeholder || ""}
                    {...register(
                      `${corridorPath}.leftSide.${block.name}` as any,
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
        ) : (
          <div className="flex-1 h-32 flex items-center justify-center bg-gray-100 rounded-md">
            <Button
              type="button"
              variant="secondary"
              onClick={restoreLeftSide}
              className="text-sm"
            >
              Ajouter le côté gauche
            </Button>
          </div>
        )}

        {/* Côté Droit */}
        {shouldShowRightSide ? (
          <div className="flex-1 bg-lightGray2 h-fit p-2 rounded-md flex flex-wrap gap-4 items-start">
            <div className="w-full flex justify-between items-center">
              <h4 className="font-semibold text-gray-700">Côté Droit</h4>
              {isLeftSideVisible && (
                <Button
                  type="button"
                  variant="transparent"
                  onClick={removeRightSide}
                  className="text-red-500 hover:text-red-700"
                  title="Supprimer ce côté"
                >
                  <EyeOff size={16} />
                </Button>
              )}
            </div>

            {corridorErrors?.rightSide &&
              typeof corridorErrors.rightSide === "object" &&
              "message" in corridorErrors.rightSide && (
                <div className="w-full p-2 bg-red-100 text-red-700 text-sm rounded">
                  {corridorErrors.rightSide.message as string}
                </div>
              )}

            {InputAndSelectBlock("right").map((block) => (
              <LabelBlock
                key={block.label}
                label={block.label}
                error={
                  corridorErrors?.rightSide && block.name
                    ? (corridorErrors.rightSide as any)[block.name]?.message
                    : undefined
                }
                className={{
                  label: `${formColor} text-sm pr-3`,
                  content: `text-sm ${block.className || ""}`,
                }}
              >
                {block.type === "select" ? (
                  <Select
                    className="w-fit bg-white border border-black-500 rounded-md"
                    options={block.options}
                    value={
                      block.name === "side"
                        ? rightSideSide
                        : block.name === "type"
                        ? rightSideSide
                        : undefined
                    }
                    {...register(
                      `${corridorPath}.rightSide.${block.name}` as any
                    )}
                    onChange={(e) =>
                      handleSelectChange(e, "rightSide", block.name)
                    }
                  />
                ) : (
                  <input
                    type={block.type}
                    className={twMerge(
                      "w-fit outline-none rounded-md px-2 py-1",
                      block.type === "number" ? "max-w-[60px]" : "w-[7rem]",
                      block?.className || ""
                    )}
                    placeholder={block.placeholder || ""}
                    {...register(
                      `${corridorPath}.rightSide.${block.name}` as any,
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
        ) : (
          <div className="flex-1 h-32 flex items-center justify-center bg-gray-100 rounded-md">
            <Button
              type="button"
              variant="secondary"
              onClick={restoreRightSide}
              className="text-sm"
            >
              Ajouter le côté droit
            </Button>
          </div>
        )}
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

// Définir les blocs d'entrée et de sélection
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
      { label: "Suivis", value: "suivis" },
      { label: "Pair", value: "pair" },
      { label: "Impair", value: "impair" },
    ],
    value: "suivis",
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
