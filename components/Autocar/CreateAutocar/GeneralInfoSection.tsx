import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { PlaneTakeoff } from "lucide-react";
import { SectionProps } from "../types";
import { generalFields, colorBlockTitle, colorLabelBlock } from "./utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";

const GeneralInfoSection: React.FC<SectionProps> = ({
  register,
  control,
  errors,
}) => {
  return (
    <BlockTitle
      title="INFORMATIONS GÉNÉRALES"
      icon={<PlaneTakeoff className="w-5 h-5" />}
      color={colorBlockTitle}
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
      }}
    >
      {/* Rendu des champs généraux */}
      {generalFields.map((field) => (
        <LabelBlock
          key={field.name}
          className={{
            label: `${colorLabelBlock}`,
          }}
          error={errors[field.name]?.message}
          label={field.label}
        >
          {field.type === "select" ? (
            <Controller
              name={field.name}
              control={control}
              rules={{ required: field.required }}
              render={({ field: formField }) => {
                const safeValue =
                  formField.value === null ? "" : formField.value;

                return (
                  <Select
                    options={field.options || []}
                    value={safeValue}
                    onChange={formField.onChange}
                    className="w-full"
                  />
                );
              }}
            />
          ) : (
            <Input
              type={field.type}
              {...register(field.name, { required: field.required })}
              placeholder={field.placeholder}
              className="w-full"
            />
          )}
        </LabelBlock>
      ))}
    </BlockTitle>
  );
};

export default GeneralInfoSection;
