import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { PlaneLanding } from "lucide-react";
import InfoBlock from "@/components/Form/InfoBlock";
import { SectionProps } from "../types";
import {
  colorBlockTitle,
  colorLabelBlock,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";
import { TransportType, getArrivalFields, getTransportLabels } from "@/types/transportConfig";

interface ArrivalSectionProps extends SectionProps {
  transportType?: TransportType;
}

const ArrivalSection: React.FC<ArrivalSectionProps> = ({
  register,
  control,
  errors,
  transportType = 'flight',
}) => {
  const labels = getTransportLabels(transportType);
  const fields = getArrivalFields(transportType);

  return (
    <BlockTitle
      title={labels.arrivalTitle}
      icon={<PlaneLanding className="w-5 h-5" />}
      color={colorBlockTitle}
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
      }}
    >
      {/* Rendu des champs d'arrivée */}
      {fields.map((field) => (
        <LabelBlock
          key={field.name}
          className={{
            label: `${colorLabelBlock} w-[12rem]`,
          }}
          error={errors[field.name]?.message}
          label={field.label}
        >
          {field.type === "select" ? (
            <Controller
              name={field.name}
              control={control}
              rules={{ required: field.required }}
              defaultValue={field.defaultValue}
              render={({ field: formField }) => (
                <Select
                  options={field.options || []}
                  value={formField.value || ""}
                  onChange={formField.onChange}
                  className="w-[5rem] text-center"
                />
              )}
            />
          ) : (
            <Input
              type={field.type}
              {...register(field.name, { required: field.required })}
              placeholder={field.placeholder}
              className="w-[12rem]"
            />
          )}
        </LabelBlock>
      ))}

      <InfoBlock
        {...register("arrivalInformation")}
        className={{
          label: colorLabelBlock,
        }}
      />
    </BlockTitle>
  );
};

export default ArrivalSection;
