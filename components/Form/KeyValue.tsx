import React from "react";
import { Trash2, Plus } from "lucide-react";
import SelectBlock from "./SelectBlock";
import { Control, UseFormRegister, useFieldArray } from "react-hook-form";
import { twMerge } from "tailwind-merge";

interface DynamicField {
  key: string;
  value: string;
  id?: string;
  dbId?: string;
  toDelete?: boolean;
}

interface DynamicKeyValueFieldsProps {
  control: Control<any>;
  register: UseFormRegister<any>;
  errors?: any;
  name: string;
  keyOptions: { value: string; label: string }[];
  className?: {
    container?: string;
    label?: string;
    content?: string;
    select?: string;
    addField?: string;
    inputContainer?: string;
  };
}

function DynamicKeyValueFields({
  control,
  register,
  errors,
  name,
  keyOptions,
  className,
}: DynamicKeyValueFieldsProps) {
  const { fields, append, remove, update } = useFieldArray<{
    [key: string]: DynamicField[];
  }>({
    control,
    name: name,
  });

  const handleAddField = () => {
    append({ key: keyOptions[0].value, value: "" });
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
          <Plus size={16} className="mr-1" /> Ajouter un champ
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
              "flex items-center space-x-2 mb-2",
              className?.content
            )}
          >
            <SelectBlock
              options={keyOptions}
              value={(field as DynamicField).key}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                update(index, { ...field, key: e.target.value });
              }}
              error={
                errors?.[name]?.[index]?.key?.message ||
                errors?.[name]?.[index]?.value?.message
              }
              className={{
                label: className?.label,
                content: className?.content,
                select: className?.select,
              }}
            >
              <div
                className={twMerge(
                  "flex items-center w-full space-x-2",
                  className?.inputContainer
                )}
              >
                <input
                  type="text"
                  className="flex-grow py-2 px-3 outline-none"
                  placeholder="Valeur"
                  {...register(`${name}.${index}.value`)}
                />
                <input type="hidden" {...register(`${name}.${index}.key`)} />
                <div className="flex items-center space-x-2">
                  {fields.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveField(index)}
                      className="text-red-500 hover:text-red-700 pr-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </SelectBlock>
          </div>
        );
      })}
    </div>
  );
}

export default DynamicKeyValueFields;
