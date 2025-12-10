import {
  UseFormRegister,
  FieldErrors,
  Controller,
  Control,
} from "react-hook-form";
import { RoomTypeFormData } from "@/types/hosting";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Link from "next/link";
import { twMerge } from "tailwind-merge";
import Input from "@/components/Form/Input";
import Image from "@/components/Image/Image";
// Constants
export const formColor = "bg-secondary after:bg-secondary";

export const blockTitleBaseClassNames = {
  title: "text-black-500",
  content:
    "bg-lightBrown border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
};

export const hoursOptions = Array.from({ length: 24 }, (_, i) =>
  i.toString().padStart(2, "0")
);

export const minutesOptions = Array.from({ length: 60 }, (_, i) =>
  i.toString().padStart(2, "0")
);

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
  className = "w-full p-2 outline-none",
  containerClassName = "w-full max-w-none",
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
        containerOuter: containerClassName,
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
  prefix:
    | "regularBeds"
    | "extraBeds"
    | `sections.${number}.regularBeds`
    | `sections.${number}.extraBeds`;
  control: Control<RoomTypeFormData>;
  bedTypeOptions: { label: string; value: string }[];
};

export const BedRow = ({
  register,
  errors,
  index,
  prefix,
  control,
  bedTypeOptions,
}: BedRowProps) => {
  // Helper function to safely get nested errors
  const getError = (field: string) => {
    const parts = prefix.split(".");
    if (parts.length > 2) {
      // This is a section bed (sections.0.regularBeds)
      const sectionIndex = parseInt(parts[1]);
      const bedType = parts[2] as "regularBeds" | "extraBeds";
      return errors.sections?.[sectionIndex]?.[bedType]?.[index]?.[field]
        ?.message;
    }
    // This is a regular bed at root level
    return errors[prefix as "regularBeds" | "extraBeds"]?.[index]?.[field]
      ?.message;
  };

  const isExtraBeds = prefix.includes("extraBeds");

  return (
    <div
      className={`grid items-end gap-4 w-full
        grid-cols-1
        sm:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]
        `}
    >
      {/* 1 — Select : prend toute la largeur */}
      <LabelBlock
        error={getError("bedType")}
        label={prefix.includes("regularBeds") ? "Type de lits" : "Autre types"}
        className={{
          label: formColor,
          containerOuter: `w-full min-w-0 ${
            isExtraBeds ? "sm:col-span-5" : ""
          }`,
        }}
      >
        <Controller
          name={`${prefix}.${index}.bedType` as const}
          control={control}
          render={({ field }) => (
            <Select
              className="bg-white w-full"
              {...field}
              options={[
                { label: "Veuillez sélectionner un type de lit", value: "" },
                ...bedTypeOptions,
              ]}
            />
          )}
        />
      </LabelBlock>

      {/* 2 — Nombre de lits */}
      <LabelBlock
        label={prefix.includes("regularBeds") ? "Nombre de lits" : "Nombre"}
        error={getError("bedCount")}
        withColon={prefix.includes("regularBeds")}
        className={{
          label: `${formColor} p-1 justify-center`,
          container: "flex-col gap-2",
          containerOuter: "w-full max-w-none",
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

      {/* 3 — Adultes par lit */}
      <LabelBlock
        label="Adultes par lit"
        error={getError("adultCount")}
        className={{
          label: `${formColor} p-1`,
          container: "flex-col gap-2",
          containerOuter: "w-full",
        }}
      >
        <Input
          type="text"
          placeholder="2"
          {...register(`${prefix}.${index}.adultCount`, {
            setValueAs: convertToNumber,
          })}
          className="w-24 h-full min-h-10 border-none outline-none"
        />
      </LabelBlock>

      <div className="flex items-center justify-center h-10 mb-6">
        <span className="text-black-500">Ou</span>
      </div>

      {/* 4 — Enfants par lit */}
      <LabelBlock
        label="Enfants par lit"
        error={getError("childCount")}
        className={{
          label: `${formColor} p-1`,
          container: "flex-col gap-2",
          containerOuter: "w-full",
        }}
      >
        <Input
          type="text"
          placeholder="1"
          {...register(`${prefix}.${index}.childCount`, {
            setValueAs: convertToNumber,
          })}
          className="w-24 h-full min-h-10 border-none outline-none"
        />
      </LabelBlock>
    </div>
  );
};

export type TimeSelectProps = {
  errors: FieldErrors<RoomTypeFormData>;
  startName: string;
  endName: string;
  control: Control<RoomTypeFormData>;
};

export const TimeSelector = ({
  errors,
  startName,
  control,
  endName,
}: TimeSelectProps) => (
  <LabelBlock
    className={{
      label: formColor,
      containerOuter: "w-full max-w-none",
      content: "flex items-center gap-2",
    }}
    label="Heure de nettoyage"
    error={
      (errors[startName as keyof RoomTypeFormData]?.message ||
        errors[endName as keyof RoomTypeFormData]?.message) as string
    }
  >
    <Controller
      control={control}
      name={startName as keyof RoomTypeFormData}
      render={({ field }) => (
        <Select
          className="bg-white w-full text-center p-2 border border-slate-200"
          value={field.value as string}
          onChange={(e) => field.onChange(e.target.value)}
          options={hoursOptions.map((hour) => ({
            label: hour,
            value: hour,
          }))}
        />
      )}
    />
    <span className="text-black-500 text-center">à</span>
    <Controller
      control={control}
      name={endName as keyof RoomTypeFormData}
      render={({ field }) => (
        <Select
          className="bg-white w-full text-center p-2 border border-slate-200"
          value={field.value as string}
          onChange={(e) => field.onChange(e.target.value)}
          options={minutesOptions.map((minute) => ({
            label: minute,
            value: minute,
          }))}
        />
      )}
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
  control: Control<RoomTypeFormData>;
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
  control,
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
    <Controller
      control={control}
      name={name as keyof RoomTypeFormData}
      render={({ field }) => (
        <Select
          {...field}
          value={
            typeof field.value === "string" || typeof field.value === "number"
              ? field.value
              : ""
          }
          className={`bg-white w-full ${className || ""}`}
          options={[
            { label: "veuillez sélectionner une option", value: "" },
            ...options?.map((option) => ({
              label: option.label,
              value: option.value,
            })),
          ]}
        />
      )}
    />
  </LabelBlock>
);

export const RoomDetailsHeader = ({
  register,
}: {
  register: UseFormRegister<RoomTypeFormData>;
}) => (
  <div className="ml-2 flex items-center gap-4 border border-lightBrown2 rounded-md p-3 bg-white">
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-black-500 whitespace-nowrap">
        Heure d'arrivée
      </span>
      <Input
        type="time"
        className="border border-gray-300 rounded-md px-2 py-1"
        {...register("arrivalTime")}
      />
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-black-500 whitespace-nowrap">
        Heure de départ
      </span>
      <Input
        type="time"
        className="border border-gray-300 rounded-md px-2 py-1"
        {...register("departureTime")}
      />
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-black-500 whitespace-nowrap">
        Nuit minimum
      </span>
      <Input
        type="text"
        className="border border-gray-300 rounded-md px-2 py-1 w-16 text-center"
        {...register("minStay", {
          setValueAs: convertToNumber,
        })}
      />
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-black-500 whitespace-nowrap">
        Nuit maximum
      </span>
      <Input
        type="text"
        className="border border-gray-300 rounded-md px-2 py-1 w-16 text-center"
        {...register("maxStay", {
          setValueAs: convertToNumber,
        })}
      />
    </div>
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
    className={twMerge("p-2 rounded-md", className)}
    title={title}
  >
    <Image width={30} height={30} src="/svgs/icons/creation2.svg" alt={title} />
  </Link>
);
