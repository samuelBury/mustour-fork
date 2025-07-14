import {
  UseFormRegister,
  FieldErrors,
  Control,
  useFieldArray,
  Controller,
} from "react-hook-form";
import { Fragment } from "react";
import { RoomTypeFormData, GroupedSettings } from "@/types/hosting";
import LabelBlock from "../../Form/LabelBlock";
import Select from "../../Form/Select";
import Photo from "../../Form/Photo";
import PhotosInput from "@/components/Form/PhotoInputs";
import RowsManager from "@/components/RowsManager";
import Checkbox from "@/components/Form/Checkbox";
import { roomTypeOptions, TO_DELETE } from "./RoomDetailsService";
import {
  FormInput,
  TimeSelector,
  BedRow as UtilsBedRow,
  SelectOptions,
  formColor,
  RoomDetailsHeader as UtilsRoomDetailsHeader,
  type BedRowProps,
  SettingsLink,
} from "./RoomDetailsUtils";
import { useHostingContext } from "@/contexts/hostingContext";
import { toast } from "@/components/ui/use-toast";
import Toggle from "@/components/Form/Toggle";
import OptionsIcon from "../OptionsIcon";
// Types
export type FormProps = {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  control: Control<RoomTypeFormData>;
};

export type PhotoProps = FormProps & {
  roomPhoto: File | string | null;
  setRoomPhoto: (photo: File | string | null) => void;
};

export type RoomPlanPhotoProps = FormProps & {
  roomPlanPhoto: File | string | null;
  setRoomPlanPhoto: (photo: File | string | null) => void;
};

// Components
export const RoomDetailsHeader = UtilsRoomDetailsHeader;

export const RoomDetailsForm = ({
  register,
  errors,
  control,
  roomPhoto,
  setRoomPhoto,
}: PhotoProps) => {
  const { settings } = useHostingContext();

  return (
    <div className="flex flex gap-8">
      <Photo
        photo={roomPhoto}
        setPhoto={setRoomPhoto}
        classNames={{
          container: "w-[15%]",
          image: "max-h-[200px]",
        }}
        maxSize={1024 * 1024 * 5} // 1 MB maximum
        onSizeError={(_, maxSize: number) => {
          toast({
            title: "Erreur lors de la téléchargement de la photo",
            description: `Le fichier est trop lourd. La taille maximale est de ${
              maxSize / 1024 / 1024
            } MB.`,
          });
        }}
        handleDeletePhoto={() => setRoomPhoto(TO_DELETE)}
        label="Photo principale"
      />

      <div className="flex flex-col justify-around gap-10">
        <div className="flex justify-between gap-4">
          <FormInput
            register={register}
            errors={errors}
            name="name"
            label="Nom de la chambre"
            placeholder="Nom de la chambre"
            className="w-full min-w-400 h-full border-none outline-none"
            containerClassName="lg:w-[700px]"
          />

          <LabelBlock
            className={{
              label: formColor,
              container: "lg:w-[500px]",
            }}
            label="Type de la chambre"
            error={errors.type?.message}
          >
            <SettingsLink title="Ajouter un type de chambre" />
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  className="bg-white w-full"
                  value={field.value || ""}
                  onChange={(e) => field.onChange(e.target.value)}
                  options={
                    settings?.roomTypes?.map((type) => ({
                      label: type.label,
                      value: type.value,
                    })) || []
                  }
                />
              )}
            />
          </LabelBlock>
        </div>

        <div className="flex justify-between gap-4">
          <FormInput
            register={register}
            errors={errors}
            name="totalRooms"
            label="N de chambres total dans l'hotel"
            placeholder="12"
            isNumber
          />

          <FormInput
            register={register}
            errors={errors}
            name="numberOfRoomsAllocated"
            label="N de chambres allotés"
            placeholder="12"
            isNumber
          />

          <FormInput
            register={register}
            errors={errors}
            name="size"
            label="Taille de la chambre"
            placeholder="12"
            isNumber
            suffix="m²"
          />

          <TimeSelector
            register={register}
            errors={errors}
            startName="cleaningTimeStart"
            endName="cleaningTimeEnd"
          />
        </div>

        <div className="flex justify-between gap-4">
          {roomTypeOptions.occupancyInputs.map((input) => (
            <FormInput
              key={input.label}
              register={register}
              errors={errors}
              name={input.name}
              label={input.label}
              placeholder={input.placeholder}
              isNumber
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const RoomPhotosSection = ({ register, control }: FormProps) => {
  const {
    fields: photoFields,
    append: photoAppend,
    remove: photoRemove,
    update: photoUpdate,
  } = useFieldArray({
    control,
    name: "photos",
  });

  const handleRemovePhoto = (index: number) => {
    const photo = photoFields[index];
    if (photo.id) {
      // Si la photo a un ID (existe déjà en base), la marquer comme à supprimer
      photoUpdate(index, { ...photo, toDelete: true });
    } else {
      // Sinon, la supprimer directement du tableau
      photoRemove(index);
    }
  };

  return (
    <>
      <span className="text-lg min-w-[200px] font-bold text-black-500">
        Ajouter les photos de la chambre
      </span>
      <PhotosInput
        photos={photoFields.map((field) => ({
          file: field.file,
          id: field.id,
          dbId: field.dbId,
          toDelete: field.toDelete,
          description: field.description,
        }))}
        onAddPhoto={(file: File) => photoAppend({ file })}
        removePhoto={handleRemovePhoto}
        register={register}
      />
    </>
  );
};

export const RoomDescriptionSection = ({
  register,
  errors,
}: {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
}) => (
  <>
    <span className="text-lg min-w-[200px] font-bold text-black-500">
      Description de la chambre et informations
    </span>
    <span className="text-red-500">{errors.description?.message}</span>
    <textarea
      className="w-full p-5 min-h-[200px] rounded-md h-full border-none outline-none"
      {...register("description")}
    />
  </>
);

export const BedRow = ({
  register,
  errors,
  index,
  prefix,
  bedTypeOptions,
}: BedRowProps) => (
  <UtilsBedRow
    register={register}
    errors={errors}
    index={index}
    prefix={prefix}
    bedTypeOptions={bedTypeOptions}
  />
);

export const BedsSection = ({ register, errors, control }: FormProps) => {
  const { settings } = useHostingContext();
  const {
    fields: bedFields,
    append: bedAppend,
    remove: bedRemove,
  } = useFieldArray({
    control,
    name: "regularBeds",
  });

  const {
    fields: extraBedFields,
    append: extraBedAppend,
    remove: extraBedRemove,
  } = useFieldArray({
    control,
    name: "extraBeds",
  });

  const bedTypeOptions = settings?.bedTypes || [];
  const extraBedTypeOptions = settings?.extraBedTypes || [];
  return (
    <>
      <RowsManager
        values={bedFields}
        onAdd={() =>
          bedAppend({ bedType: "", bedCount: 1, adultCount: 1, childCount: 0 })
        }
        onRemove={bedRemove}
        renderRow={(_field, index) => (
          <BedRow
            register={register}
            errors={errors}
            index={index}
            prefix="regularBeds"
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
        renderRow={(_field, index) => (
          <BedRow
            register={register}
            errors={errors}
            index={index}
            prefix="extraBeds"
            bedTypeOptions={extraBedTypeOptions}
          />
        )}
      />
    </>
  );
};

export const EquipmentSection = ({
  register,
  control,
  errors,
  roomPlanPhoto,
  setRoomPlanPhoto,
}: RoomPlanPhotoProps) => {
  const { settings } = useHostingContext();
  const {
    fields: supplyEquipmentFields,
    append: supplyEquipmentAppend,
    remove: supplyEquipmentRemove,
  } = useFieldArray({
    control,
    name: "supplyEquipment",
  });

  const {
    fields: optionsFields,
    append: optionsAppend,
    remove: optionsRemove,
  } = useFieldArray({
    control,
    name: "options",
  });

  return (
    <div className="flex justify-between w-full gap-4">
      <Photo
        label="Plan de la chambre"
        photo={roomPlanPhoto}
        classNames={{
          container: "w-[15%]",
          image: "max-h-[200px]",
        }}
        maxSize={1024 * 1024 * 5}
        onSizeError={(_, maxSize: number) => {
          toast({
            title: "Erreur lors de la téléchargement du plan de la chambre",
            description: `Le fichier est trop lourd. La taille maximale est de ${
              maxSize / 1024 / 1024
            } MB.`,
          });
        }}
        setPhoto={setRoomPlanPhoto}
        handleDeletePhoto={() => setRoomPlanPhoto(TO_DELETE)}
      />

      <div className="ml-20 justify-around flex flex-col gap-4 w-full">
        <div className="grid grid-cols-4 gap-4 w-full">
          {roomTypeOptions.equipmentOptions.map((option) => {
            return (
              <Fragment key={option.label}>
                <Checkbox
                  className={{
                    label: "text-2xl",
                    input: "w-5 h-5",
                  }}
                  icon={<OptionsIcon value={option.value} />}
                  key={option.label}
                  label={option.label}
                  {...register(`equipmentOptions.${option.value}` as const)}
                />
              </Fragment>
            );
          })}
        </div>
        <div className="flex justify-between items-start gap-4 w-full">
          <RowsManager
            values={optionsFields}
            onAdd={() => optionsAppend({ label: "" })}
            onRemove={optionsRemove}
            renderRow={(_field, index) => (
              <SelectOptions
                register={register}
                errors={errors}
                prefix="options"
                index={index}
                name={`options.${index}.label`}
                options={settings?.options}
                label="Options"
              >
                <SettingsLink title="Ajouter une option" />
              </SelectOptions>
            )}
          />
          <Toggle label="Possibilité lit bébé" {...register("babyBed")} />

          <RowsManager
            values={supplyEquipmentFields}
            onAdd={() => supplyEquipmentAppend({ label: "" })}
            onRemove={supplyEquipmentRemove}
            renderRow={(_field, index) => (
              <SelectOptions
                register={register}
                errors={errors}
                prefix="supplyEquipment"
                index={index}
                name={`supplyEquipment.${index}.label`}
                options={settings?.supplyEquipment}
                label="Equipements supplémentaires"
              >
                <SettingsLink title="Ajouter un équipement supplémentaire" />
              </SelectOptions>
            )}
          />
        </div>
      </div>
    </div>
  );
};
