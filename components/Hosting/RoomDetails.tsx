import BlockTitle from "@/components/BlockTitle";
import Select from "../Form/Select";
import LabelBlock from "../Form/LabelBlock";
import Photo from "../Form/Photo";
import { useState } from "react";
import PhotosInput from "@/components/Form/PhotoInputs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoomTypeFormData, roomTypeSchema } from "@/types/hosting";
import { useFieldArray } from "react-hook-form";
import RowsManager from "@/components/RowsManager";
import Checkbox from "@/components/Form/Checkbox";
const formColor = "bg-secondary after:bg-secondary";

const RoomDetails = ({
  photo,
  defaultValues,
}: {
  photo?: File | string | null;
  defaultValues?: RoomTypeFormData;
}) => {
  const [roomPhoto, setRoomPhoto] = useState<File | string | null>(photo);
  const [roomPlanPhoto, setRoomPlanPhoto] = useState<File | string | null>(
    null
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    watch,
  } = useForm<RoomTypeFormData>({
    resolver: zodResolver(roomTypeSchema),
    defaultValues: {
      photos: [],
      regularBeds: [
        {
          bedType: "",
        },
      ],
      extraBeds: [
        {
          bedType: "couchage",
          bedCount: 1,
          persons: 1,
        },
      ],
      equipmentOptions:
        defaultValues?.equipmentOptions ||
        equipmentOptions.reduce(
          (acc, option) => ({
            ...acc,
            [option.value]: false,
          }),
          {}
        ),
      options: defaultValues?.options || [options[0]],
      supplyEquipment: defaultValues?.supplyEquipment || [
        supplyEquipmentOptions[0],
      ],
      ...defaultValues,
    },
  });

  // Pour les photos
  const {
    fields: photoFields,
    append: photoAppend,
    remove: photoRemove,
  } = useFieldArray({
    control,
    name: "photos",
  });

  // Pour les lits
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

  console.log(watch());

  return (
    <div className="flex flex-col gap-10 my-10">
      <BlockTitle
        color="#C7B198"
        classNames={{
          title: "text-black-500",
          content:
            "bg-lightBrown border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
        outside
        rightElement={
          <div className="ml-2 flex w-full justify-around border border-lightGray2 rounded-md p-2 bg-white h-full gap-12">
            <span className="text-black-500">heure d'arrivée</span>
            <input
              type="time"
              className="border border-black-500 rounded-md"
              {...register("arrivalTime")}
            />
            <span className="text-black-500">heure de départ</span>
            <input
              type="time"
              className="border border-black-500 rounded-md"
              {...register("departureTime")}
            />
            <span className="text-black-500">Nuit minimum</span>
            <input
              type="number"
              className="border max-w-24 border-black-500 rounded-md"
              {...register("minStay", { valueAsNumber: true })}
            />
            <span className="text-black-500">Nuit maximum</span>
            <input
              type="number"
              className="border max-w-24 border-black-500 rounded-md"
              {...register("maxStay", { valueAsNumber: true })}
            />
          </div>
        }
        title="Details de la chambre"
      >
        <div className="flex flex-wrap lg:flex-nowrap gap-4 w-full">
          <Photo
            photo={roomPhoto}
            setPhoto={setRoomPhoto}
            handleDeletePhoto={() => setRoomPhoto(null)}
          />

          <div className="flex w-full pr-20 flex-col gap-10">
            <div className="flex justify-between gap-4">
              <LabelBlock
                className={{
                  label: formColor,
                  container: "lg:w-[700px]",
                }}
                label="Nom de la chambre"
              >
                <input
                  type="text"
                  className="w-full min-w-400 h-full border-none outline-none"
                  placeholder="Nom de la chambre"
                  {...register("name")}
                />
              </LabelBlock>

              <LabelBlock
                className={{
                  label: formColor,
                  container: "lg:w-[500px]",
                }}
                label="Type de la chambre"
              >
                <Select
                  className="bg-white w-full"
                  {...register("type")}
                  options={[
                    { label: "Suite junior", value: "juniorSuite" },
                    { label: "Suite royale", value: "royalSuite" },
                    { label: "Chambre", value: "room" },
                    { label: "Appartement", value: "apartment" },
                  ]}
                />
              </LabelBlock>
            </div>
            <div className="flex justify-between gap-4">
              <LabelBlock
                className={{ label: formColor }}
                label="Nombre de chambres"
              >
                <input
                  type="number"
                  className="w-24 h-full border-none outline-none"
                  placeholder="12"
                  {...register("numberOfRooms", { valueAsNumber: true })}
                />
              </LabelBlock>

              <LabelBlock
                className={{ label: formColor }}
                label="Taille de la chambre"
              >
                <input
                  type="number"
                  className="h-full w-24 border-none outline-none"
                  placeholder="12"
                  {...register("size", { valueAsNumber: true })}
                />
                <span className="text-black-500">m²</span>
              </LabelBlock>

              <LabelBlock
                className={{ label: formColor }}
                label="Heure de nettoyage"
              >
                <Select
                  className="bg-white w-16"
                  {...register("cleaningTimeStart")}
                  options={hoursOptions.map((hour) => ({
                    label: hour,
                    value: hour,
                  }))}
                />
                <span className="text-black-500 bg-lightBrown h-full flex items-center justify-center px-2">
                  à
                </span>
                <Select
                  className="bg-white w-16"
                  {...register("cleaningTimeEnd")}
                  options={minutesOptions.map((minute) => ({
                    label: minute,
                    value: minute,
                  }))}
                />
              </LabelBlock>
            </div>
            <div className="flex justify-between gap-4">
              {occupancyInputs.map((input) => (
                <LabelBlock
                  key={input.label}
                  className={{ label: formColor }}
                  label={input.label}
                >
                  <input
                    type={input.type}
                    className="h-full w-24 border-none outline-none"
                    placeholder={input.placeholder}
                    {...register(input.name as keyof RoomTypeFormData, {
                      valueAsNumber: true,
                    })}
                  />
                </LabelBlock>
              ))}
            </div>
          </div>
        </div>
      </BlockTitle>

      <BlockTitle
        color="#C7B198"
        title="Photo"
        classNames={{
          title: "text-black-500",
          content:
            "bg-lightBrown flex-row items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <span className="text-lg min-w-[200px] font-bold text-black-500">
          Ajouter les photos de la chambre
        </span>
        <PhotosInput
          photos={photoFields.map((field) => ({
            file: field.file,
            id: field.id,
            toDelete: field.toDelete,
            description: field.description,
          }))}
          onAddPhoto={(file: File) => photoAppend({ file })}
          removePhoto={photoRemove}
          register={register}
        />
      </BlockTitle>

      <BlockTitle
        color="#C7B198"
        title="Description"
        classNames={{
          title: "text-black-500",
          content:
            "bg-lightBrown flex-row items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <span className="text-lg min-w-[200px] font-bold text-black-500">
          Description de la chambre et informations
        </span>
        <textarea
          className="w-full min-h-[200px] rounded-md h-full border-none outline-none"
          {...register("description")}
        />
      </BlockTitle>

      <BlockTitle
        color="#C7B198"
        title="Lits"
        classNames={{
          title: "text-black-500",
          content:
            "bg-lightBrown flex-row justify-between items-end gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <RowsManager
          values={bedFields}
          onAdd={() =>
            bedAppend({ bedType: "single", bedCount: 1, persons: 1 })
          }
          onRemove={(index) => bedRemove(index)}
          renderRow={(_field, index) => (
            <div className="flex items-end gap-4 w-full">
              <LabelBlock label="Type de lits" className={{ label: formColor }}>
                <Select
                  className="bg-white w-full"
                  {...register(`regularBeds.${index}.bedType` as const)}
                  options={[
                    { label: "Lit simple", value: "single" },
                    { label: "Lit double", value: "double" },
                  ]}
                />
              </LabelBlock>
              <LabelBlock
                label="Nombre de lits"
                className={{
                  label: `${formColor} p-1`,
                  container: "flex-col gap-2",
                }}
              >
                <input
                  type="number"
                  placeholder="2"
                  {...register(`regularBeds.${index}.bedCount`, {
                    valueAsNumber: true,
                  })}
                  className="w-24 h-full min-h-10 border-none outline-none"
                />
              </LabelBlock>

              {/* Nombre de personnes */}
              <LabelBlock
                label="Nombre de personnes"
                className={{
                  label: `${formColor} p-1`,
                  container: "flex-col gap-2",
                }}
              >
                <input
                  type="number"
                  placeholder="2"
                  {...register(`regularBeds.${index}.persons`, {
                    valueAsNumber: true,
                  })}
                  className="w-24 h-full min-h-10 border-none outline-none"
                />
              </LabelBlock>
            </div>
          )}
        />

        <RowsManager
          values={extraBedFields}
          onAdd={() =>
            extraBedAppend({ bedType: "Couchage", bedCount: 1, persons: 1 })
          }
          onRemove={(index) => extraBedRemove(index)}
          renderRow={(_field, index) => (
            <div className="flex items-end gap-4 w-full">
              {/* Type de lits */}
              <LabelBlock label="Type de lits" className={{ label: formColor }}>
                <Select
                  className="bg-white w-full"
                  {...register(`extraBeds.${index}.bedType` as const)}
                  options={[
                    { label: "Couchage", value: "couchage" },
                    { label: "Canapé lit", value: "couch" },
                  ]}
                />
              </LabelBlock>

              {/* Nombre de lits */}
              <LabelBlock
                label="Nombre de lits"
                className={{
                  label: `${formColor} p-1`,
                  container: "flex-col gap-2",
                }}
              >
                <input
                  type="number"
                  placeholder="2"
                  {...register(`extraBeds.${index}.bedCount`, {
                    valueAsNumber: true,
                  })}
                  className="w-24 h-full min-h-10 border-none outline-none"
                />
              </LabelBlock>

              {/* Nombre de personnes */}
              <LabelBlock
                label="Nombre de personnes"
                className={{
                  label: `${formColor} p-1`,
                  container: "flex-col gap-2",
                }}
              >
                <input
                  type="number"
                  placeholder="2"
                  {...register(`extraBeds.${index}.persons`, {
                    valueAsNumber: true,
                  })}
                  className="w-24 h-full min-h-10 border-none outline-none"
                />
              </LabelBlock>
            </div>
          )}
        />
      </BlockTitle>

      <BlockTitle
        color="#C7B198"
        title="Equipements et Options"
        classNames={{
          title: "text-black-500",
          content:
            "bg-lightBrown flex-row justify-between items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <Photo
          classNames={{
            container: "min-w-[20%]",
          }}
          photo={roomPlanPhoto}
          setPhoto={setRoomPlanPhoto}
          handleDeletePhoto={() => setRoomPlanPhoto(null)}
          label="Plans de la chambres"
        />
        <div className="flex flex-col gap-4 w-full">
          <div className="grid grid-cols-4 gap-4 w-full">
            {equipmentOptions.map((option) => (
              <Checkbox
                className={{
                  label: "text-2xl",
                  input: "w-5 h-5",
                }}
                key={option.label}
                label={option.label}
                {...register(`equipmentOptions.${option.value}` as const)}
              />
            ))}
          </div>
          <div className="flex justify-between gap-4 w-full">
            <RowsManager
              values={optionsFields}
              onAdd={() => optionsAppend({ label: "" })}
              onRemove={optionsRemove}
              renderRow={(_field, index) => {
                return (
                  <LabelBlock
                    key={_field.label}
                    label="Options"
                    className={{ label: formColor }}
                  >
                    <Select
                      {...register(`options.${index}.label` as const)}
                      key={_field.label}
                      className="bg-white w-full"
                      options={options.map((option) => ({
                        label: option.label,
                        value: option.value,
                      }))}
                    />
                  </LabelBlock>
                );
              }}
            />

            <RowsManager
              values={supplyEquipmentFields}
              onAdd={() => supplyEquipmentAppend({ label: "" })}
              onRemove={supplyEquipmentRemove}
              renderRow={(_field, index) => {
                return (
                  <LabelBlock
                    key={_field.label}
                    label="Equipements supplémentaires"
                    className={{ label: formColor }}
                  >
                    <Select
                      {...register(`supplyEquipment.${index}.label` as const)}
                      key={_field.label}
                      className="bg-white w-full"
                      options={supplyEquipmentOptions.map((option) => ({
                        label: option.label,
                        value: option.value,
                      }))}
                    />
                  </LabelBlock>
                );
              }}
            />
          </div>
        </div>
      </BlockTitle>
    </div>
  );
};

export default RoomDetails;

const hoursOptions = Array.from({ length: 24 }, (_, i) =>
  i.toString().padStart(2, "0")
);

const minutesOptions = Array.from({ length: 60 }, (_, i) =>
  i.toString().padStart(2, "0")
);

const occupancyInputs = [
  {
    label: "Nbre max de personnes",
    type: "number",
    placeholder: "4",
    name: "maxOccupancy",
  },
  {
    label: "Nbre max d'adultes",
    type: "number",
    placeholder: "2",
    name: "adults",
  },
  {
    label: "Nbre max d'enfants",
    type: "number",
    placeholder: "2",
    name: "children",
  },
  {
    label: "Nbre max de bébés",
    type: "number",
    placeholder: "1",
    name: "infants",
  },
];

const equipmentOptions = [
  { label: "TV", value: "tv" },
  { label: "Wi-Fi", value: "wifi" },
  { label: "Mini-bar", value: "mini-bar" },
  { label: "Climatisation", value: "climatisation" },
  { label: "Parking", value: "parking" },
  { label: "Lave-linge", value: "lave-linge" },
  { label: "Lave-vaisselle", value: "lave-vaisselle" },
  { label: "Baignoire", value: "baignoire" },
  { label: "Douche", value: "douche" },
  { label: "Jacuzzi", value: "jacuzzi" },
  { label: "Piscine", value: "piscine" },
];

const options = [
  { label: "Balcon", value: "balcony" },
  { label: "Terrace", value: "terrace" },
  { label: "Jardin", value: "garden" },
  { label: "Piscine", value: "pool" },
  { label: "Jacuzzi", value: "jacuzzi" },
];

const supplyEquipmentOptions = [
  { label: "Machine à café", value: "coffeeMachine" },
  { label: "Playstation", value: "playstation" },
];
