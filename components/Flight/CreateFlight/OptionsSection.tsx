import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { UtensilsCrossed, Plus, Trash2 } from "lucide-react";
import { OptionSectionProps } from "@/components/Flight/types";
import {
  colorBlockTitle,
  colorLabelBlock,
  mealTypes,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";

const OptionsSection: React.FC<OptionSectionProps> = ({
  register,
  control,
  errors,
  fields,
  append,
  remove,
}) => {
  return (
    <BlockTitle
      title="OPTIONS"
      icon={<UtensilsCrossed className="w-5 h-5" />}
      color={colorBlockTitle}
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "space-y-4",
      }}
    >
      <div className="space-y-4">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="flex flex-wrap gap-6 p-4 border rounded-md relative"
          >
            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.transportOptions?.[index]?.type?.toString()}
              label="Type de restauration"
            >
              <Controller
                name={`transportOptions.${index}.type`}
                control={control}
                render={({ field }) => (
                  <Select
                    options={mealTypes}
                    value={field.value || ""}
                    onChange={field.onChange}
                    className="w-[12rem] text-center"
                  />
                )}
              />
            </LabelBlock>

            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.transportOptions?.[index]?.details?.message}
              label="Détails"
            >
              <Input
                type="text"
                {...register(`transportOptions.${index}.details` as const)}
                placeholder="Spécifications particulières"
                className="w-[15rem] "
              />
            </LabelBlock>

            {index > 0 && (
              <button
                type="button"
                onClick={() => remove(index)}
                className="absolute top-2 right-2 text-red-500"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={() => append({ type: "regular" })}
          className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
        >
          <Plus size={18} /> Ajouter une option de restauration
        </button>
      </div>
    </BlockTitle>
  );
};

export default OptionsSection;
