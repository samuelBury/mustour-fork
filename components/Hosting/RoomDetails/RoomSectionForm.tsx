import {
  UseFormRegister,
  FieldErrors,
  Control,
  useFieldArray,
} from "react-hook-form";
import { RoomTypeFormData } from "@/types/hosting";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import { BedRow } from "./RoomDetailsUtils";
import RowsManager from "@/components/RowsManager";
import { useHostingContext } from "@/contexts/hostingContext";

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

  const bedTypeOptions = settings?.bedTypes || [];
  const extraBedTypeOptions = settings?.extraBedTypes || [];

  return (
    <div className="space-y-4">
      <LabelBlock
        label="Vue"
        className={{ containerOuter: "w-full max-w-none" }}
        error={errors.sections?.[sectionIndex]?.view?.message}
      >
        <Input
          {...register(`sections.${sectionIndex}.view`)}
          placeholder="Vue (ex: Mer, Jardin, Piscine...)"
          className="w-full p-2 rounded border-none outline-none"
        />
      </LabelBlock>

      <div className="flex gap-4">
        <RowsManager
          values={regularBedFields}
          onAdd={() =>
            regularBedAppend({
              bedType: "",
              bedCount: 1,
              adultCount: 1,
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
          onAdd={() =>
            extraBedAppend({
              bedType: "",
              bedCount: 1,
              adultCount: 1,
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
