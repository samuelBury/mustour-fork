import React from "react";
import { Trash2, Plus } from "lucide-react";
import { Control, UseFormRegister, useFieldArray } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import LabelBlock from "./LabelBlock";

interface DynamicField {
  place: string;
  distance: string;
  hours: string;
  minutes: string;
  toDelete?: boolean;
  dbId?: string;
}

interface DistanceTimeFieldProps {
  control: Control<any>;
  register: UseFormRegister<any>;
  errors?: any;
  name: string;
  className?: {
    container?: string;
    content?: string;
    addField?: string;
    inputContainer?: string;
  };
}

function DistanceTimeField({
  control,
  register,
  errors,
  name,
  className,
}: DistanceTimeFieldProps) {
  const { fields, append, remove, update } = useFieldArray<{
    [key: string]: DynamicField[];
  }>({
    control,
    name: name,
  });

  const handleAddField = () => {
    append({ place: "", distance: "", hours: "00", minutes: "00" });
  };

  const handleRemoveField = (indexToRemove: number) => {
    if (fields[indexToRemove].dbId === undefined) {
      remove(indexToRemove);
    } else {
      update(indexToRemove, {
        ...fields[indexToRemove],
        toDelete: true,
      });
    }
  };

  const hoursOptions = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  const minutesOptions = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  return (
    <div className={twMerge("space-y-2", className?.container)}>
      <div
        className={twMerge(
          "flex items-center justify-end mb-4",
          className?.addField
        )}
      >
        <button
          type="button"
          onClick={handleAddField}
          className="bg-blue-500 text-white p-2 rounded flex items-center"
        >
          <Plus size={16} className="mr-1" /> Ajouter une distance
        </button>
      </div>

      {fields.map((field, index) => {
        if (field.toDelete) {
          return null;
        }
        return (
          <div
            key={field.id}
            className={twMerge(
              "flex items-center space-x-2 mb-2 bg-gray-50 p-4 rounded-lg",
              className?.content
            )}
          >
            <div className="flex-1 grid grid-cols-[2fr_1fr_2fr] gap-4 items-center">
              <LabelBlock
                error={errors?.[name]?.[index]?.place?.message}
                label="Lieu"
              >
                <input
                  type="text"
                  className="w-[100px] p-2 border rounded"
                  placeholder="Lieu"
                  {...register(`${name}.${index}.place`)}
                />

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    className="w-[100px] p-2 border rounded"
                    placeholder="Distance"
                    {...register(`${name}.${index}.distance`)}
                  />
                  <span className="text-gray-500">KM</span>
                </div>

                <div className="flex items-center space-x-2">
                  <select
                    className="p-2 border rounded"
                    {...register(`${name}.${index}.hours`)}
                  >
                    {hoursOptions.map((hour) => (
                      <option key={hour} value={hour}>
                        {hour}
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-500">H</span>
                  <select
                    className="p-2 border rounded"
                    {...register(`${name}.${index}.minutes`)}
                  >
                    {minutesOptions.map((minute) => (
                      <option key={minute} value={minute}>
                        {minute}
                      </option>
                    ))}
                  </select>
                </div>
              </LabelBlock>
            </div>

            <button
              type="button"
              onClick={() => handleRemoveField(index)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}

      {errors?.[name] && (
        <p className="text-red-500 text-sm mt-1">{errors[name].message}</p>
      )}
    </div>
  );
}

export default DistanceTimeField;
