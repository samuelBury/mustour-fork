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
  if (value === "" || value === undefined || value === null) return undefined;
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

  return (
    <BlockTitle
      title="Chambres Communicantes"
      color="#5FA8D3"
      defaultFolded={true}
      rightElement={
        <Button
          type="button"
          onClick={handleAddBlock}
          className="mt-2 w-fit bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 flex items-center gap-2"
        >
          <Plus size={16} />
        </Button>
      }
      classNames={{
        title: "text-md text-white",
        content: "p-4",
      }}
    >
      {connectingRoomsArray.fields.map((field, blockIndex) => (
        <div
          key={field.id}
          className="flex flex-col mb-4 bg-gray-100 p-4 rounded-md shadow relative"
        >
          <button
            type="button"
            onClick={() => handleRemoveBlock(blockIndex)}
            className="absolute top-2 right-2 text-red-500 hover:text-red-700"
          >
            <Trash size={20} />
          </button>

          <div className="flex flex-wrap items-center gap-4">
            {Array.isArray(
              watch(`floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`)
            ) &&
              watch(
                `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
              ).map((_, roomIndex) => (
                <div key={roomIndex} className="flex items-center gap-2">
                  <LabelBlock
                    label={`Chambre N°  `}
                    error={
                      errors?.[
                        `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms.${roomIndex}`
                      ]?.message
                    }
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
                    <button
                      type="button"
                      onClick={() => handleRemoveRoom(blockIndex, roomIndex)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash size={20} />
                    </button>
                  )}

                  {roomIndex <
                    watch(
                      `floors.${floorIndex}.connectingRooms.${blockIndex}.rooms`
                    ).length -
                      1 && <DoorOpen size={24} className="text-gray-600" />}
                </div>
              ))}

            <button
              type="button"
              onClick={() => handleAddRoom(blockIndex)}
              title="Ajouter une chambre"
              className="text-blue-500 hover:text-blue-700 flex items-center gap-1"
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      ))}
    </BlockTitle>
  );
};

export default ConnectingRoomsInput;
