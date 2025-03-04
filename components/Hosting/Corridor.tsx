import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { corridorSchema, SideSchema } from "@/types/hosting";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { PlusCircle, Trash } from "lucide-react";

interface CorridorFormProps {
  defaultValues?: {
    sides: SideSchema[];
    communicatingRooms: number[][];
  };
}

const CorridorForm = ({ defaultValues }: CorridorFormProps) => {
  const { register, handleSubmit, watch, setValue } = useForm({
    resolver: zodResolver(corridorSchema),
    defaultValues,
  });

  const sides = watch("sides");
  const communicatingRooms = watch("communicatingRooms");

  const addCommunicatingRoom = () => {
    setValue("communicatingRooms", [...communicatingRooms, [1, 2]]);
  };

  const removeCommunicatingRoom = (index) => {
    setValue(
      "communicatingRooms",
      communicatingRooms.filter((_, i) => i !== index)
    );
  };

  return (
    <BlockTitle title="Couloir" defaultFolded={false}>
      {sides.map((_, index) => (
        <div key={index} className="flex gap-4">
          <LabelBlock label="Côté">
            <select {...register(`sides.${index}.side`)}>
              <option value="droit">Droit</option>
              <option value="gauche">Gauche</option>
            </select>
          </LabelBlock>
          <LabelBlock label="Type">
            <select {...register(`sides.${index}.type`)}>
              <option value="suivis">Suivis</option>
              <option value="pair">Pair</option>
              <option value="impair">Impair</option>
            </select>
          </LabelBlock>
          <LabelBlock label="Du N°">
            <input type="number" {...register(`sides.${index}.from`)} />
          </LabelBlock>
          <LabelBlock label="Au N°">
            <input type="number" {...register(`sides.${index}.to`)} />
          </LabelBlock>
          <LabelBlock label="Vue">
            <input type="text" {...register(`sides.${index}.view`)} />
          </LabelBlock>
        </div>
      ))}
      <div className="mt-4">
        <h3 className="text-lg font-bold">Chambres Communicantes</h3>
        {communicatingRooms.map((roomPair, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="number"
              {...register(`communicatingRooms.${index}.0`)}
            />
            <span>-</span>
            <input
              type="number"
              {...register(`communicatingRooms.${index}.1`)}
            />
            <button
              type="button"
              onClick={() => removeCommunicatingRoom(index)}
            >
              <Trash className="text-red-500 w-5 h-5" />
            </button>
          </div>
        ))}
        <button type="button" onClick={addCommunicatingRoom} className="mt-2">
          <PlusCircle className="text-green-500 w-5 h-5" /> Ajouter
        </button>
      </div>
    </BlockTitle>
  );
};

export default CorridorForm;
