"use client";

import { DoorOpen, Plus, Trash } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Building } from "@/types/building";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";

const formColor = "bg-secondary after:bg-secondary";

// Fonction pour convertir en nombre
const convertToNumber = (value: string) => {
  if (value === "" || value === undefined || value === null) return null;
  return Number(value);
};

interface ConnectingRoomsProps {
  floorIndex: number;
}

const ConnectingRoomsInput = ({ floorIndex }: ConnectingRoomsProps) => {
  const {
    control,
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<Building>();

  const connectingRoomsArray = useFieldArray({
    control,
    name: `floors.${floorIndex}.connectingRooms`,
  });

  const handleAddBlock = () => {
    connectingRoomsArray.append({ rooms: [1, 2] });
  };

  const handleRemoveBlock = (blockIndex: number) => {
    connectingRoomsArray.remove(blockIndex);
  };

  const handleAddRoom = (blockIndex: number) => {
    const currentRooms = [
      ...watch(`floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`),
    ];
    currentRooms.push(undefined);
    setValue(
      `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`,
      currentRooms
    );
  };

  const handleRemoveRoom = (blockIndex: number, roomIndex: number) => {
    const currentRooms = [
      ...watch(`floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`),
    ];
    if (currentRooms.length > 2) {
      currentRooms.splice(roomIndex, 1);
      setValue(
        `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`,
        currentRooms
      );
    }
  };

  // Récupérer les erreurs pour cet étage
  const floorErrors = errors?.floors?.[floorIndex];

  // Trouver les erreurs pour les chambres communicantes
  const connectingRoomsErrors = floorErrors?.connectingRooms;

  return (
    <BlockTitle
      title="Chambres Communicantes"
      color="#5FA8D3"
      defaultFolded={true}
      rightElement={
        <Button
          type="button"
          onClick={handleAddBlock}
          variant="primary"
          className="mt-2 w-fit flex items-center gap-2"
        >
          <Plus size={16} />
        </Button>
      }
      classNames={{
        title: "text-md text-white",
        content: "p-4",
      }}
    >
      {/* Message d'erreur global pour les chambres communicantes */}
      {connectingRoomsArray.fields.length === 0 && connectingRoomsErrors && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          Il faut au moins un groupe de chambres communicantes avec au minimum 2
          chambres
        </div>
      )}

      {connectingRoomsArray.fields.map((field, blockIndex) => {
        // Récupérer les erreurs spécifiques à ce bloc de chambres communicantes
        const blockErrors = connectingRoomsErrors?.[blockIndex];

        return (
          <div
            key={field.id}
            className="flex flex-col mb-4 bg-gray-100 p-4 rounded-md shadow relative"
          >
            <Button
              type="button"
              variant="transparent"
              onClick={() => handleRemoveBlock(blockIndex)}
              className="absolute top-2 right-2 text-red-500 hover:text-red-700"
            >
              <Trash size={20} />
            </Button>

            {/* Afficher l'erreur pour ce bloc de chambres communicantes */}
            {blockErrors &&
              blockErrors.rooms &&
              typeof blockErrors.rooms === "object" &&
              "message" in blockErrors.rooms && (
                <div className="mb-3 p-2 bg-red-100 text-red-700 text-sm rounded">
                  {blockErrors.rooms.message as string}
                </div>
              )}

            <div className="flex flex-wrap items-center gap-4">
              {Array.isArray(
                watch(
                  `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
                )
              ) &&
                watch(
                  `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
                ).map((_, roomIndex) => {
                  // Récupérer l'erreur pour cette chambre spécifique
                  const roomError = blockErrors?.rooms?.[roomIndex]?.message;

                  return (
                    <div key={roomIndex} className="flex items-center gap-2">
                      <LabelBlock
                        label={`Chambre N°`}
                        error={roomError as string}
                        className={{
                          label: `${formColor} text-sm pr-3`,
                          content: "text-sm",
                        }}
                      >
                        <input
                          type="number"
                          {...register(
                            `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms.${roomIndex}`,
                            {
                              setValueAs: convertToNumber,
                            }
                          )}
                          className="w-16 border border-gray-300 rounded-md p-2"
                          placeholder={`${roomIndex + 1}`}
                        />
                      </LabelBlock>

                      {watch(
                        `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
                      ).length > 2 && (
                        <Button
                          type="button"
                          variant="transparent"
                          onClick={() =>
                            handleRemoveRoom(blockIndex, roomIndex)
                          }
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash size={20} />
                        </Button>
                      )}

                      {roomIndex <
                        watch(
                          `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
                        ).length -
                          1 && <DoorOpen size={24} className="text-gray-600" />}
                    </div>
                  );
                })}

              <Button
                type="button"
                variant="transparent"
                onClick={() => handleAddRoom(blockIndex)}
                title="Ajouter une chambre"
                className="text-blue-500 hover:text-blue-700 flex items-center gap-1"
              >
                <Plus size={20} />
              </Button>
            </div>
          </div>
        );
      })}

      {/* Afficher un message informatif si aucune chambre communicante n'a été ajoutée */}
      {connectingRoomsArray.fields.length === 0 && (
        <div className="text-gray-600 italic text-sm">
          Aucune chambre communicante n'a été ajoutée. Cliquez sur le bouton "+"
          pour en ajouter.
        </div>
      )}
    </BlockTitle>
  );
};

export default ConnectingRoomsInput;
