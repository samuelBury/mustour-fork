import React from "react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { PlaneTakeoff } from "lucide-react";
import { SectionProps, FieldConfig } from "@/components/Flight/types";
import {
  colorBlockTitle,
  colorLabelBlock,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";
import { TransportType, getGeneralFields, getTransportLabels } from "@/types/transportConfig";

interface GeneralInfoSectionProps extends SectionProps {
  transportType?: TransportType;
}

const GeneralInfoSection: React.FC<GeneralInfoSectionProps> = ({
  register,
  control,
  errors,
  transportType = 'flight',
}) => {
  const labels = getTransportLabels(transportType);
  const fields = getGeneralFields(transportType);

  // Champs spécifiques autocar
  const autocarFields: FieldConfig[] = transportType === 'autocar' ? [
    {
      name: 'driverName',
      label: 'Nom du chauffeur',
      placeholder: 'Jean Dupont',
      type: 'text',
      required: true,
    },
    {
      name: 'driverPhone',
      label: 'Téléphone du chauffeur',
      placeholder: '+33 6 12 34 56 78',
      type: 'text',
      required: false,
    },
    {
      name: 'prestationType',
      label: 'Type de prestation',
      placeholder: 'Transport régulier',
      type: 'text',
      required: false,
    },
  ] : [];

  const allFields = [...fields, ...autocarFields];

  return (
    <BlockTitle
      title={labels.generalTitle}
      icon={<PlaneTakeoff className="w-5 h-5" />}
      color={colorBlockTitle}
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
      }}
    >
      {/* Rendu des champs généraux */}
      {allFields.map((field) => (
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
              render={({ field: formField }) => (
                <Select
                  options={field.options || []}
                  value={formField.value || ""}
                  onChange={formField.onChange}
                  className="w-full"
                />
              )}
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
