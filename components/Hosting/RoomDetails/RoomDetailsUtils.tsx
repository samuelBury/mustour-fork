import { UseFormRegister, FieldErrors } from "react-hook-form";
import { RoomTypeFormData } from "@/types/hosting";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Link from "next/link";
import { Settings } from "lucide-react";
import { twMerge } from "tailwind-merge";
import Input from "@/components/Form/Input";
// Constants
export const formColor = "bg-secondary after:bg-secondary";

export const blockTitleBaseClassNames = {
  title: "text-black-500",
  content:
    "bg-lightBrown border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
};

export const hoursOptions = Array.from({ length: 24 }, (_, i) =>
  i.toString().padStart(2, "0")
);

export const minutesOptions = Array.from({ length: 60 }, (_, i) =>
  i.toString().padStart(2, "0")
);

export const occupancyInputs = [
  {
    label: "Nbre max de personnes",
    placeholder: "4",
    name: "maxOccupancy",
  },
  {
    label: "Nbre max d'adultes",
    placeholder: "2",
    name: "adults",
  },
  {
    label: "Nbre max d'enfants",
    placeholder: "2",
    name: "children",
  },
  {
    label: "Nbre max de bébés",
    placeholder: "1",
    name: "infants",
  },
];

export const equipmentOptions = [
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

export const options = [
  { label: "Balcon", value: "balcony" },
  { label: "Terrace", value: "terrace" },
  { label: "Jardin", value: "garden" },
  { label: "Piscine", value: "pool" },
  { label: "Jacuzzi", value: "jacuzzi" },
];

export const supplyEquipmentOptions = [
  { label: "Machine à café", value: "coffeeMachine" },
  { label: "Playstation", value: "playstation" },
];

export const roomTypes = [
  { label: "Suite junior", value: "juniorSuite" },
  { label: "Suite royale", value: "royalSuite" },
  { label: "Chambre", value: "room" },
  { label: "Appartement", value: "apartment" },
];

export const regularBedTypes = [
  { label: "Lit simple", value: "single" },
  { label: "Lit double", value: "double" },
];

export const extraBedTypes = [
  { label: "Couchage", value: "couchage" },
  { label: "Canapé lit", value: "couch" },
];

// Utility functions
export const convertToNumber = (v: string) => (v === "" ? null : Number(v));

// Utility components
export type FormInputProps = {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  name: keyof RoomTypeFormData | string;
  label: string;
  placeholder?: string;
  isNumber?: boolean;
  className?: string;
  containerClassName?: string;
  suffix?: string;
};

export const FormInput = ({
  register,
  errors,
  name,
  label,
  placeholder = "",
  isNumber = false,
  className = "w-24 text-center font-bold h-full border-none outline-none",
  containerClassName,
  suffix,
}: FormInputProps) => {
  const error = name.includes(".")
    ? errors[name.split(".")[0] as keyof RoomTypeFormData]?.[name.split(".")[1]]
        ?.message
    : errors[name as keyof RoomTypeFormData]?.message;

  return (
    <LabelBlock
      className={{
        label: formColor,
        container: containerClassName,
      }}
      label={label}
      error={error as string}
    >
      <Input
        type="text"
        className={className}
        placeholder={placeholder}
        {...register(name as keyof RoomTypeFormData, {
          setValueAs: isNumber ? convertToNumber : undefined,
        })}
      />
      {suffix && <span className="text-black-500">{suffix}</span>}
    </LabelBlock>
  );
};

export type BedRowProps = {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  index: number;
  prefix: "regularBeds" | "extraBeds";
  bedTypeOptions: { label: string; value: string }[];
};

export const BedRow = ({
  register,
  errors,
  index,
  prefix,
  bedTypeOptions,
}: BedRowProps) => (
  <div className="flex items-end gap-4 w-full">
    <LabelBlock
      error={errors[prefix]?.[index]?.bedType?.message}
      label={prefix === "regularBeds" ? "Type de lits" : "Autre types"}
      className={{ label: formColor }}
    >
      <Select
        className="bg-white w-full"
        {...register(`${prefix}.${index}.bedType` as const)}
        options={bedTypeOptions}
      />
    </LabelBlock>

    <LabelBlock
      label="Nombre de lits"
      error={errors[prefix]?.[index]?.bedCount?.message}
      className={{
        label: `${formColor} p-1`,
        container: "flex-col gap-2",
      }}
    >
      <Input
        type="text"
        placeholder="2"
        {...register(`${prefix}.${index}.bedCount`, {
          setValueAs: convertToNumber,
        })}
        className="w-24 h-full min-h-10 border-none outline-none"
      />
    </LabelBlock>

    <LabelBlock
      label="Nombre de personnes"
      error={errors[prefix]?.[index]?.persons?.message}
      className={{
        label: `${formColor} p-1`,
        container: "flex-col gap-2",
      }}
    >
      <Input
        type="text"
        placeholder="2"
        {...register(`${prefix}.${index}.persons`, {
          setValueAs: convertToNumber,
        })}
        className="w-24 h-full min-h-10 border-none outline-none"
      />
    </LabelBlock>
  </div>
);

export type TimeSelectProps = {
  register: UseFormRegister<RoomTypeFormData>;
  errors: FieldErrors<RoomTypeFormData>;
  startName: string;
  endName: string;
};

export const TimeSelector = ({
  register,
  errors,
  startName,
  endName,
}: TimeSelectProps) => (
  <LabelBlock
    className={{ label: formColor }}
    label="Heure de nettoyage"
    error={
      (errors[startName as keyof RoomTypeFormData]?.message ||
        errors[endName as keyof RoomTypeFormData]?.message) as string
    }
  >
    <Select
      className="bg-white w-16"
      {...register(startName as keyof RoomTypeFormData)}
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
      {...register(endName as keyof RoomTypeFormData)}
      options={minutesOptions.map((minute) => ({
        label: minute,
        value: minute,
      }))}
    />
  </LabelBlock>
);

export type SelectOptionsProps = {
  register: UseFormRegister<RoomTypeFormData>;
  name: string;
  options: { label: string; value: string }[];
  label: string;
  className?: string;
  index: number;
  prefix: "options" | "supplyEquipment";
  errors: FieldErrors<RoomTypeFormData>;
  children?: React.ReactNode;
};

export const SelectOptions = ({
  register,
  name,
  options,
  label,
  index,
  prefix,
  className,
  errors,
  children,
}: SelectOptionsProps) => (
  <LabelBlock
    error={errors[prefix]?.[index]?.label?.message as string}
    label={label}
    className={{ label: formColor }}
  >
    {children}
    <Select
      {...register(name as keyof RoomTypeFormData)}
      className={`bg-white w-full ${className || ""}`}
      options={options?.map((option) => ({
        label: option.label,
        value: option.value,
      }))}
    />
  </LabelBlock>
);

export const RoomDetailsHeader = ({
  register,
}: {
  register: UseFormRegister<RoomTypeFormData>;
}) => (
  <div className="ml-2 text-lg font-bold flex w-full justify-around border border-lightGray2 rounded-md p-2 bg-white h-full gap-12">
    <span className="text-black-500">heure d'arrivée</span>
    <Input
      type="time"
      className="border border-black-500 rounded-md"
      {...register("arrivalTime")}
    />
    <span className="text-black-500">heure de départ</span>
    <Input
      type="time"
      className="border border-black-500 rounded-md"
      {...register("departureTime")}
    />
    <span className="text-black-500">Nuit minimum</span>
    <Input
      type="text"
      className="border max-w-24 border-black-500 rounded-md"
      {...register("minStay", {
        setValueAs: convertToNumber,
      })}
    />
    <span className="text-black-500">Nuit maximum</span>
    <Input
      type="text"
      className="border max-w-24 border-black-500 rounded-md"
      {...register("maxStay", {
        setValueAs: convertToNumber,
      })}
    />
  </div>
);

export const SettingsLink = ({
  title,
  className,
}: {
  title: string;
  className?: string;
}) => (
  <Link
    target="_blank"
    href="/admin/room-type-settings"
    className={twMerge("bg-white p-2 rounded-md", className)}
    title={title}
  >
    <Settings className="w-4 h-4" />
  </Link>
);
