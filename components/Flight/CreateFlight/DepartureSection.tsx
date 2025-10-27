import React from "react";
import LabelBlock from "@/components/Form/LabelBlock";
import { PlaneTakeoff, Files } from "lucide-react";
import InfoBlock from "@/components/Form/InfoBlock";
import Button from "@/components/Button";
import { SectionProps } from "../types";
import {
  colorBlockTitle,
  colorLabelBlock,
} from "@/components/Flight/utils";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { Controller } from "react-hook-form";
import BlockSelect from "@/components/BlockSelect";
import { TransportType, getDepartureFields, getTransportLabels } from "@/types/transportConfig";

interface DepartureSectionProps extends SectionProps {
  documentsCount: number;
  onOpenDocumentsModal: () => void;
  transportType?: TransportType;
}

const onSelectChange = (value: string) => {
  value === "flight"
    ? (window.location.href = "/dashboard/flight/add")
    : (window.location.href = "/dashboard/autocar/add");
};

const DepartureSection: React.FC<DepartureSectionProps> = ({
  register,
  control,
  errors,
  documentsCount,
  onOpenDocumentsModal,
  transportType = 'flight',
}) => {
  const labels = getTransportLabels(transportType);
  const fields = getDepartureFields(transportType);

  return (
    <BlockSelect
      title={labels.departureTitle}
      icon={<PlaneTakeoff className="w-5 h-5" />}
      color={colorBlockTitle}
      selectOptions={[
        {
          label: "Vol",
          value: "flight",
        },
        {
          label: "Autocar",
          value: "autocar",
        },
      ]}
      onSelectChange={onSelectChange}
      // outside
      rightElement={
        <div className="flex justify-end w-full items-center gap-2">
          <Button
            type="button"
            variant="primary"
            className="bg-[#cbb130]"
            size="md"
            icon={Files}
            onClick={onOpenDocumentsModal}
          >
            Documents {documentsCount > 0 && `(${documentsCount})`}
          </Button>
        </div>
      }
      classNames={{
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md pb-0 pt-0",
        content: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
      }}
    >
      {/* Rendu des champs de départ */}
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
                  value={formField.value}
                  onChange={formField.onChange}
                  className="w-[5rem] text-center"
                />
              )}
            />
          ) : (
            <Input
              type={field.type}
              {...register(field.name, { required: field.required })}
              className="w-[12rem]"
              placeholder={field.placeholder}
            />
          )}
        </LabelBlock>
      ))}

      <InfoBlock
        {...register("departureInformation")}
        className={{
          label: colorLabelBlock,
        }}
      />
    </BlockSelect>
  );
};

export default DepartureSection;
