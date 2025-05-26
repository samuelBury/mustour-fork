import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { Plus, Trash2 } from "lucide-react";
import { FlightClassSectionProps } from "../types";
import {
  colorBlockTitle,
  colorLabelBlock,
  flightClasses,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";
import Button from "@/components/Button";

const FlightClassesSection: React.FC<FlightClassSectionProps> = ({
  register,
  control,
  errors,
  fields,
  append,
  remove,
}) => {
  return (
    <BlockTitle
      title="CLASSES DE VOL"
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
            className="flex flex-wrap gap-4 p-4 border rounded-md relative"
          >
            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.flightClasses?.[index]?.name?.message}
              label="Classe"
            >
              <Controller
                name={`flightClasses.${index}.name`}
                control={control}
                render={({ field }) => (
                  <Select
                    options={flightClasses}
                    value={field.value || ""}
                    onChange={field.onChange}
                    className="w-full"
                  />
                )}
              />
            </LabelBlock>

            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.flightClasses?.[index]?.availableSeats?.message}
              label="Sièges disponibles"
            >
              <Input
                type="number"
                {...register(`flightClasses.${index}.availableSeats` as const, {
                  valueAsNumber: true,
                })}
                placeholder="120"
                className="w-full"
              />
            </LabelBlock>

            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.flightClasses?.[index]?.price?.message}
              label="Prix"
            >
              <Input
                type="number"
                {...register(`flightClasses.${index}.price` as const, {
                  valueAsNumber: true,
                })}
                placeholder="450"
                className="w-full"
              />
            </LabelBlock>

            <LabelBlock
              className={{
                label: `${colorLabelBlock}`,
              }}
              error={errors?.flightClasses?.[index]?.baggageWeight?.message}
              label="Poids bagages (kg)"
            >
              <Input
                type="number"
                {...register(`flightClasses.${index}.baggageWeight` as const, {
                  valueAsNumber: true,
                })}
                placeholder="23"
                className="w-full"
              />
            </LabelBlock>

            <Button
              type="button"
              onClick={() => remove(index)}
              variant="transparent"
              className="absolute top-2 right-2 text-red-500"
            >
              <Trash2 size={18} />
            </Button>
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            append({
              name: "economy",
              availableSeats: 0,
              price: 0,
              baggageWeight: 0,
            })
          }
          className="flex items-center gap-2 text-teal-700 hover:text-teal-800"
        >
          <Plus size={18} /> Ajouter une classe de vol
        </button>
      </div>
    </BlockTitle>
  );
};

export default FlightClassesSection;
