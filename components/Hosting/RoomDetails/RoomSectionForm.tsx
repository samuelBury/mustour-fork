import {
  UseFormRegister,
  FieldErrors,
  Control,
  useFieldArray,
  Controller,
} from "react-hook-form";
import { RoomTypeFormData } from "@/types/hosting";
import LabelBlock from "@/components/Form/LabelBlock";
import { BedRow } from "./RoomDetailsUtils";
import RowsManager from "@/components/RowsManager";
import { useHostingContext } from "@/contexts/hostingContext";
import Select from "@/components/Form/Select";

interface RoomSectionFormProps {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  control: Control<RoomTypeFormData>;
  sectionIndex: number;
}

export const RoomSectionForm = ({
  register,
  errors,
  control,
  sectionIndex,
}: RoomSectionFormProps) => {
  const { settings } = useHostingContext();

  const {
    fields: regularBedFields,
    append: regularBedAppend,
    remove: regularBedRemove,
  } = useFieldArray({
    control,
    name: `sections.${sectionIndex}.regularBeds` as const,
  });

  const {
    fields: extraBedFields,
    append: extraBedAppend,
    remove: extraBedRemove,
  } = useFieldArray({
    control,
    name: `sections.${sectionIndex}.extraBeds` as const,
  });

  console.log("regularBedFields", regularBedFields);
  console.log("extraBedFields", extraBedFields);

  const bedTypeOptions = settings?.bedTypes || [];
  const extraBedTypeOptions = settings?.extraBedTypes || [];
  const viewOptions = [
    { value: "", label: "Veuillez sélectionner une vue" },
    { value: "mer", label: "Mer" },
    { value: "jardin", label: "Jardin" },
    { value: "piscine", label: "Piscine" },
    { value: "montagne", label: "Montagne" },
    { value: "ville", label: "Ville" },
  ];

  return (
    <div className="space-y-4">
      <LabelBlock
        label="Vue"
        error={errors.sections?.[sectionIndex]?.view?.message}
      >
        <Controller
          control={control}
          name={`sections.${sectionIndex}.view`}
          render={({ field }) => (
            <Select
              options={viewOptions}
              value={field.value}
              onChange={field.onChange}
              className="w-full bg-white"
            />
          )}
        />
      </LabelBlock>

      <div className="flex gap-4">
        <RowsManager
          values={regularBedFields}
          bedTypeLabel="Type de lits"
          onAdd={() =>
            regularBedAppend({
              bedType: "",
              bedCount: 0,
              adultCount: 0,
              childCount: 0,
            })
          }
          onRemove={regularBedRemove}
          renderRow={(_, index) => (
            <BedRow
              register={register}
              errors={errors}
              index={index}
              control={control}
              prefix={`sections.${sectionIndex}.regularBeds`}
              bedTypeOptions={bedTypeOptions}
            />
          )}
        />
        <RowsManager
          values={extraBedFields}
          classNames={{
            container: "ml-[80px]",
          }}
          bedTypeLabel="Autre types"
          onAdd={() =>
            extraBedAppend({
              bedType: "",
              bedCount: 0,
              adultCount: 0,
              childCount: 0,
            })
          }
          onRemove={extraBedRemove}
          renderRow={(_, index) => (
            <BedRow
              register={register}
              errors={errors}
              index={index}
              control={control}
              prefix={`sections.${sectionIndex}.extraBeds`}
              bedTypeOptions={extraBedTypeOptions}
            />
          )}
        />
      </div>
    </div>
  );
};
