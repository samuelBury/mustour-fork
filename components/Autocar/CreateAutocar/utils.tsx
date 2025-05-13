// Import des dépendances
import { Controller, UseFormRegister, Control } from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { FieldConfig } from "../types";
import type { AutocarFormData } from "@/types/autocar";

// Constantes visuelles
export const colorBlockTitle = "#C7B198";
export const colorLabelBlock = "bg-primary-950 after:bg-primary-950";

// Options pour les listes déroulantes
export const mealTypes = [
  { value: "regular", label: "Normale" },
  { value: "vegan", label: "Végan" },
  { value: "vegetarian", label: "Végétarien" },
  { value: "kosher", label: "Cacher" },
  { value: "halal", label: "Halal" },
  { value: "glutenFree", label: "Sans gluten" },
  { value: "other", label: "Autre" },
];

export const autocarClasses = [
  { value: "economy", label: "Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First Class" },
];

// Génération des options d'heures par tranches de 15 minutes
export const timeOptions = Array.from({ length: 24 * 4 }, (_, i) => {
  const hour = Math.floor(i / 4);
  const minute = (i % 4) * 15;
  return {
    value: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
    label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
  };
});

// Configuration des champs pour chaque section
export const departureFields: FieldConfig[] = [
  {
    name: "departureCountry",
    label: "Pays Départ",
    placeholder: "France",
    type: "text",
  },
  {
    name: "departureCity",
    label: "Ville Départ",
    placeholder: "Paris",
    type: "text",
  },
  {
    name: "departureAirport",
    label: "Aéroport Départ",
    placeholder: "Charles de Gaulle",
    type: "text",
  },
  {
    name: "departureAirportIATA",
    label: "Code IATA Départ",
    placeholder: "CDG",
    type: "text",
  },
  {
    name: "departureTerminal",
    label: "Terminal",
    placeholder: "2E",
    type: "text",
  },
  {
    name: "departureDate",
    label: "Date Départ",
    placeholder: "",
    type: "date",
  },
  {
    name: "departureTime",
    label: "Heure de décollage",
    placeholder: "",
    type: "select",
    options: timeOptions,
    defaultValue: "10:10",
  },
  {
    name: "departureGateTime",
    label: "Heure Convocation",
    placeholder: "",
    type: "select",
    options: timeOptions,
  },
  {
    name: "departureGatePlace",
    label: "Lieu Convocation",
    placeholder: "Porte B12",
    type: "text",
  },
];

export const arrivalFields: FieldConfig[] = [
  {
    name: "arrivalCountry",
    label: "Pays Arrivée",
    placeholder: "Italie",
    type: "text",
    required: true,
  },
  {
    name: "arrivalCity",
    label: "Ville Arrivée",
    placeholder: "Rome",
    type: "text",
    required: true,
  },
  {
    name: "arrivalAirport",
    label: "Aéroport Arrivée",
    placeholder: "Fiumicino",
    type: "text",
    required: true,
  },
  {
    name: "arrivalAirportIATA",
    label: "Code IATA Arrivée",
    placeholder: "FCO",
    type: "text",
  },
  {
    name: "arrivalTerminal",
    label: "Terminal",
    placeholder: "3",
    type: "text",
  },
  {
    name: "arrivalDate",
    label: "Date Arrivée",
    placeholder: "",
    type: "date",
    required: true,
  },
  {
    name: "arrivalTime",
    label: "Heure d'Atterrissage",
    placeholder: "",
    type: "select",
    options: timeOptions,
    required: true,
    defaultValue: "10:10",
  },
  {
    name: "arrivalGMT",
    label: "Heure GMT",
    placeholder: "+01:00",
    type: "text",
  },
  {
    name: "arrivalLandingTime",
    label: "Heure d'arrivée locale",
    placeholder: "",
    type: "select",
    options: timeOptions,
  },
];

export const generalFields: FieldConfig[] = [
  {
    name: "autocarNumber",
    label: "Numéro de l'autocar",
    placeholder: "AF1234",
    type: "text",
  },
  {
    name: "airline",
    label: "Compagnie de transport",
    placeholder: "Air France",
    type: "text",
  },
  {
    name: "aircraftType",
    label: "Type d'autocar",
    placeholder: "Bus 30 places",
    type: "text",
  },
  {
    name: "totalSeats",
    label: "Capacité de sieges total de l'autocar",
    placeholder: "180",
    type: "number",
  },
];

export const renderFields = (
  fields: FieldConfig[],
  register: UseFormRegister<AutocarFormData>,
  control: Control<AutocarFormData>
) => {
  return fields.map((field) => (
    <div key={field.name}>
      {field.type === "select" ? (
        <Controller
          name={field.name as any}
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
          {...register(field.name as any, { required: field.required })}
          placeholder={field.placeholder}
          className="w-full"
        />
      )}
    </div>
  ));
};
