import {
  UseFormRegister,
  FieldErrors,
  Control,
  useFieldArray,
  Controller,
} from "react-hook-form";
import { Fragment } from "react";
import { RoomTypeFormData } from "@/types/hosting";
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
import { roomTypeSelectOptions } from "@/app/constants/hosting";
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
    <div className="flex gap-6">
      <Photo
        photo={roomPhoto}
        setPhoto={setRoomPhoto}
        classNames={{
          container: "w-[180px] flex-shrink-0",
          image: "max-h-[180px]",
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

      <div className="flex-1">
        <div className="grid grid-cols-12 gap-10">
          {/* Première ligne */}

          <div className="col-span-5">
            <LabelBlock
              className={{
                label: formColor,
                containerOuter: "w-full max-w-none",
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
                    className="bg-white w-full p-2 rounded"
                    value={field.value || ""}
                    onChange={(e) => field.onChange(e.target.value)}
                    options={[
                      { label: "Sélectionnez un type de chambre", value: "" },
                      ...roomTypeSelectOptions,
                      ...(settings?.roomTypes?.map((type) => ({
                        label: type.label,
                        value: type.value,
                      })) || []),
                    ]}
                  />
                )}
              />
            </LabelBlock>
          </div>

          <div className="col-span-7">
            <FormInput
              register={register}
              errors={errors}
              name="name"
              label="Nom de la chambre"
              placeholder="Nom de la chambre"
              // className="w-full max-w-none h-full border-none outline-none"
            />
          </div>

          {/* Deuxième ligne */}
          <div className="col-span-3">
            <FormInput
              register={register}
              errors={errors}
              name="totalRooms"
              label="Chambres total"
              placeholder="12"
              isNumber
              containerClassName="w-full"
            />
          </div>

          <div className="col-span-2">
            <FormInput
              register={register}
              errors={errors}
              name="size"
              label="Taille"
              placeholder="12"
              isNumber
              suffix="m²"
              containerClassName="w-full"
            />
          </div>

          <div className="col-span-4">
            <TimeSelector
              register={register}
              errors={errors}
              startName="cleaningTimeStart"
              endName="cleaningTimeEnd"
            />
          </div>

          {/* Troisième ligne - Capacités */}
          {roomTypeOptions.occupancyInputs.map((input, index) => (
            <div key={input.label} className="col-span-3">
              <FormInput
                register={register}
                errors={errors}
                name={input.name}
                label={input.label}
                placeholder={input.placeholder}
                isNumber
                containerClassName="w-full"
              />
            </div>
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
  control,
  bedTypeOptions,
}: BedRowProps) => (
  <UtilsBedRow
    register={register}
    errors={errors}
    index={index}
    prefix={prefix}
    control={control}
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
    <div className="flex gap-4">
      <RowsManager
        values={bedFields}
        onAdd={() =>
          bedAppend({ bedType: "", bedCount: 0, adultCount: 0, childCount: 0 })
        }
        onRemove={bedRemove}
        renderRow={(_field, index) => (
          <BedRow
            register={register}
            errors={errors}
            index={index}
            control={control}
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
            bedCount: 0,
            adultCount: 0,
            childCount: 0,
          })
        }
        onRemove={extraBedRemove}
        renderRow={(_field, index) => (
          <BedRow
            register={register}
            errors={errors}
            index={index}
            control={control}
            prefix="extraBeds"
            bedTypeOptions={extraBedTypeOptions}
          />
        )}
      />
    </div>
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
                control={control}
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
                control={control}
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
