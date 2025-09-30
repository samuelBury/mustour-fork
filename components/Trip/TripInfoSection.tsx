"use client";
import { useFormContext, Controller, FieldErrors } from "react-hook-form";
import {
  Calendar,
  Building2,
  Globe,
  User2,
  Briefcase,
  User,
  DollarSign,
  FileText,
} from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import InfoBlock from "@/components/Form/InfoBlock";
import { TripFormData, TripSchemaData } from "@/types/trip";
import BlockSelect from "@/components/BlockSelect";
import Button from "@/components/Button";

const tripInfoFields = [
  {
    name: "trip.companyName",
    label: "Société",
    type: "text",
    icon: Briefcase,
    required: false,
    placeholder: "Nom de la société",
  },
  {
    name: "trip.responsibleType",
    label: "Contacts",
    type: "select",
    icon: User,
    options: [
      { value: "", label: "Veuillez sélectionner un contact" },
      { value: "Directeur", label: "Directeur" },
      { value: "Manager", label: "Manager" },
      { value: "Assistant", label: "Assistant" },
    ],
    required: false,
    placeholder: "Type de contact",
  },
  {
    name: "trip.currency",
    label: "Taux change",
    type: "select",
    icon: DollarSign,
    options: [
      { value: "EUR", label: "EURO" },
      { value: "USD", label: "USD" },
      { value: "GBP", label: "GBP" },
    ],
    required: true,
    defaultValue: "EUR",
  },
  {
    name: "trip.code",
    label: "Code",
    type: "text",
    icon: Building2,
    required: true,
    placeholder: "Code du voyage",
  },
  {
    name: "trip.name",
    label: "Nom du voyage",
    type: "text",
    icon: Globe,
    required: true,
    placeholder: "Nom du voyage",
  },
  {
    name: "trip.startDate",
    label: "Début de la période",
    type: "date",
    icon: Calendar,
    required: true,
    placeholder: "Date de début",
  },
  {
    name: "trip.endDate",
    label: "Fin de la période",
    type: "date",
    icon: Calendar,
    required: true,
    placeholder: "Date de fin",
  },
  {
    name: "trip.hostingType",
    label: "Hébergement",
    type: "select",
    icon: Building2,
    options: [
      { value: "", label: "Veuillez sélectionner un hébergement" },
      { value: "HOTEL", label: "HOTEL" },
      { value: "APPARTEMENT", label: "APPARTEMENT" },
      { value: "VILLA", label: "VILLA" },
    ],
    required: false,
    placeholder: "Type d'hébergement",
  },
  {
    name: "trip.hostingName",
    label: "Nom",
    type: "text",
    icon: Building2,
    required: false,
    placeholder: "Nom de l'hébergement",
  },
  {
    name: "trip.category",
    label: "Catégorie",
    type: "select",
    icon: Building2,
    options: [
      { value: "", label: "Veuillez sélectionner une catégorie" },
      { value: "5*", label: "5 étoiles" },
      { value: "4*", label: "4 étoiles" },
      { value: "3*", label: "3 étoiles" },
    ],
    required: false,
    placeholder: "Catégorie d'hébergement",
  },
  {
    name: "trip.city",
    label: "Ville",
    type: "text",
    icon: Globe,
    required: false,
    placeholder: "Ville",
  },
  {
    name: "trip.country",
    label: "Pays",
    type: "text",
    icon: Globe,
    required: false,
    placeholder: "Pays",
  },
];

const tripTypeOptions = [
  { value: "groupe", label: "Groupe" },
  { value: "individu", label: "Individuel" },
];

// Définir le type pour les noms de champs
type TripFieldName =
  | "trip.code"
  | "trip.name"
  | "trip.companyName"
  | "trip.currency"
  | "trip.startDate"
  | "trip.endDate"
  | "trip.hostingType"
  | "trip.hostingName"
  | "trip.category"
  | "trip.type"
  | "trip.city"
  | "trip.country";

// Ajouter le type au tableau
interface TripInfoField {
  name: TripFieldName;
  label: string;
  type: string;
  icon: React.ElementType;
  required: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
}

// Transformer notre tableau avec le nouveau type
const typedTripInfoFields: TripInfoField[] = tripInfoFields as TripInfoField[];

interface TripInfoSectionProps {
  documentsCount: number;
  onOpenDocumentsModal: () => void;
}

const getFieldError = (
  fieldName: string,
  errors: FieldErrors<TripFormData>
) => {
  const fieldKey = fieldName.split(".")[1] as keyof TripSchemaData;
  const fieldError = errors.trip?.[fieldKey];

  if (fieldError && typeof fieldError === "object" && "message" in fieldError) {
    return fieldError.message;
  }

  return undefined;
};

export default function TripInfoSection({
  documentsCount,
  onOpenDocumentsModal,
}: TripInfoSectionProps) {
  const {
    register,
    formState: { errors },
    control,
    watch,
  } = useFormContext<TripFormData>();

  const tripName = watch("trip.name");

  return (
    <BlockSelect
      title="Voyage"
      icon={<User2 className="w-5 h-5" />}
      color="#EF6D00"
      rightElement={
        <div className="flex justify-around w-full items-center gap-6">
          <LabelBlock
            label="Nom du voyage"
            className={{
              label: " bg-[#EF6D00] after:bg-[#EF6D00]",
            }}
          >
            <span className="text-black-500 pr-4">{tripName}</span>
          </LabelBlock>
          <LabelBlock
            label="Type"
            className={{
              label: " bg-[#EF6D00] after:bg-[#EF6D00]",
            }}
          >
            <Controller
              name="trip.type"
              control={control}
              rules={{ required: true }}
              render={({ field }) => (
                <Select
                  options={tripTypeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  className="w-full"
                />
              )}
            />
          </LabelBlock>

          <LabelBlock
            label="Responsable"
            error={errors.trip?.responsibleName?.message}
            className={{
              label: " bg-[#EF6D00] after:bg-[#EF6D00]",
            }}
          >
            <Input
              type="text"
              {...register("trip.responsibleName")}
              placeholder="Nom du responsable"
              className="w-full"
            />
          </LabelBlock>

          <Button
            onClick={onOpenDocumentsModal}
            variant="secondary"
            size="md"
            icon={FileText}
            className="flex items-center gap-2 px-4 py-2 bg-[#EF6D00] text-white hover:bg-[#EF6D00]/70 transition-colors"
          >
            Documents {documentsCount > 0 && `(${documentsCount})`}
          </Button>
        </div>
      }
      classNames={{
        title: "text-white",
        container:
          "bg-white shadow-md rounded-tl-[30px] rounded-tr-md rounded-bl-md rounded-br-md",
        content: "grid grid-cols-1 md:grid-cols-3 gap-4",
      }}
    >
      {typedTripInfoFields.map((field) => (
        <LabelBlock
          key={field.name}
          label={field.label}
          error={getFieldError(field.name, errors)}
          className={{
            label: " bg-[#245F89] after:bg-[#245F89]",
          }}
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
                  value={formField.value as string}
                  onChange={formField.onChange}
                  className="w-full"
                />
              )}
            />
          ) : (
            <Input
              type={field.type}
              {...register(field.name, {
                required: field.required,
                setValueAs:
                  field.type === "date"
                    ? (value) => (value ? new Date(value) : undefined)
                    : undefined,
              })}
              placeholder={field.placeholder}
              className="w-full"
            />
          )}
        </LabelBlock>
      ))}

      <InfoBlock
        {...register("trip.information")}
        className={{
          label: " bg-[#245F89] after:bg-[#245F89]",
        }}
      />
    </BlockSelect>
  );
}
