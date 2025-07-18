// Import des dépendances
import {
  Controller,
  UseFormRegister,
  Control,
  UseFormSetValue,
  UseFormGetValues,
} from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { FieldConfig } from "./types";
import type { FlightAgencySeatFormData, FlightFormData } from "@/types/flight";
import type { Path } from "react-hook-form";
import { formatDate } from "@/utils/date";
import { Column } from "@/types";
import {
  clientTypeOptions,
  seatCategoryOptions,
  seatClassOptions,
  SeatPurchaseItem,
} from "@/types/seatPurchase";
import Button from "@/components/Button";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import type { AgeType } from "@/types";

interface FlightAgeType {
  id: string;
  flightId: string;
  ageTypeId: string;
  order: number;
  isActive: boolean;
  ageType: AgeType;
}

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

export const flightClasses = [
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
    label: "Pays de Départ",
    placeholder: "France",
    type: "text",
  },
  {
    name: "departureCity",
    label: "Ville de Départ",
    placeholder: "Paris",
    type: "text",
  },
  {
    name: "departureAirport",
    label: "Aéroport de Départ",
    placeholder: "Charles de Gaulle",
    type: "text",
  },
  {
    name: "departureAirportIATA",
    label: "Code IATA de Départ",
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
    label: "Date de Départ",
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
    label: "Pays d'Arrivée",
    placeholder: "Italie",
    type: "text",
    required: true,
  },
  {
    name: "arrivalCity",
    label: "Ville d'Arrivée",
    placeholder: "Rome",
    type: "text",
    required: true,
  },
  {
    name: "arrivalAirport",
    label: "Aéroport d'Arrivée",
    placeholder: "Fiumicino",
    type: "text",
    required: true,
  },
  {
    name: "arrivalAirportIATA",
    label: "Code IATA d'Arrivée",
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
    label: "Date d'Arrivée",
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
    name: "flightNumber",
    label: "Numéro du vol",
    placeholder: "AF1234",
    type: "text",
  },
  {
    name: "airline",
    label: "Compagnie aérienne",
    placeholder: "Air France",
    type: "text",
  },
  {
    name: "aircraftType",
    label: "Type d'avion",
    placeholder: "Airbus A320",
    type: "text",
  },
  {
    name: "totalSeats",
    label: "Capacité de sieges total du vol",
    placeholder: "180",
    type: "number",
  },
];

const TotalPriceCell = ({
  control,
  setValue,
  getValues,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases" | "flightAgencySeats";
  disabled?: boolean;
}) => {
  const prefix = fieldPrefix;

  const basePrice = Number(getValues(`${prefix}.${index}.basePrice`) || 0);

  const quantity =
    fieldPrefix === "seatPurchases"
      ? Number(
          getValues(`${prefix}.${index}.quantity` as Path<FlightFormData>) || 1
        )
      : Number(
          getValues(
            `${prefix}.${index}.quantityBase` as Path<FlightFormData>
          ) || 1
        );
  const totalPrice = basePrice * quantity;

  const onTotalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTotal = parseFloat(e.target.value) || 0;
    const newBase = quantity > 0 ? newTotal / quantity : 0;
    setValue(`${prefix}.${index}.basePrice`, parseFloat(newBase.toFixed(2)));
    setValue(`${prefix}.${index}.totalPrice`, newTotal);
  };

  return (
    <div className="flex gap-2">
      <Controller
        name={`${prefix}.${index}.totalPrice`}
        control={control}
        render={({ field }) => (
          <Input
            {...field}
            type="number"
            step="0.01"
            className="w-24 p-1 border rounded"
            value={field.value || totalPrice}
            onChange={(e) => {
              field.onChange(e);
              onTotalChange(e);
            }}
            disabled={disabled}
          />
        )}
      />
    </div>
  );
};

const BasePriceCell = ({
  control,
  setValue,
  getValues,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases" | "flightAgencySeats";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.basePrice`}
      control={control}
      render={({ field }) => {
        const quantity =
          fieldPrefix === "seatPurchases"
            ? Number(
                getValues(
                  `${fieldPrefix}.${index}.quantity` as Path<FlightFormData>
                ) || 1
              )
            : Number(
                getValues(
                  `${fieldPrefix}.${index}.quantityBase` as Path<FlightFormData>
                ) || 1
              );
        return (
          <Input
            {...field}
            className="w-24 p-1 border rounded"
            onChange={(e) => {
              const bp = parseFloat(e.target.value) || 0;
              field.onChange(bp);
              setValue(
                `${fieldPrefix}.${index}.totalPrice`,
                parseFloat((bp * quantity).toFixed(2))
              );
            }}
            disabled={disabled}
          />
        );
      }}
    />
  );
};

const QuantityBaseCell = ({
  control,
  setValue,
  getValues,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "flightAgencySeats";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.quantityBase`}
      control={control}
      render={({ field }) => {
        const basePrice = Number(
          getValues(`${fieldPrefix}.${index}.basePrice`) || 0
        );
        return (
          <Input
            {...field}
            type="number"
            className="w-20 p-1 border rounded"
            disabled={disabled}
            onChange={(e) => {
              const qty = parseInt(e.target.value, 10) || 1;
              field.onChange(qty);
              console.log("basePrice * qty", basePrice, qty);
              setValue(
                `${fieldPrefix}.${index}.totalPrice`,
                parseFloat((basePrice * qty).toFixed(2))
              );
            }}
          />
        );
      }}
    />
  );
};

const QuantityMaxCell = ({
  control,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "flightAgencySeats";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.quantityMax`}
      control={control}
      render={({ field }) => (
        <Input
          {...field}
          type="number"
          className="w-20 p-1 border rounded"
          disabled={disabled}
          onChange={(e) => {
            const qty = parseInt(e.target.value, 10) || 0;
            field.onChange(qty);
          }}
        />
      )}
    />
  );
};

type AllotmentFieldPrefix =
  | "flightAgencySeatsAllotment"
  | "flightAgencySeats"
  | `allotmentAgencies.${number}.flightAgencySeats`;

export const allotmentColumns = ({
  control,
  flightAgencySeatsFields,
  editModes,
  setBaggageRow,
  fieldPrefix = "flightAgencySeatsAllotment",
  setValue,
  getValues,
  ageTypes = [],
  formatAgeTypeDisplay,
}: {
  control: Control<FlightFormData>;
  flightAgencySeatsFields: FlightAgencySeatFormData[];
  editModes: Record<string, boolean>;
  setBaggageRow: (idx: number) => void;
  fieldPrefix?: AllotmentFieldPrefix;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
}): Column<FlightAgencySeatFormData>[] => [
  {
    key: "formatedDate",
    header: "Date",
    cell: (item, index) =>
      editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`] ? (
        <Controller
          name={`${fieldPrefix}.${index}.date` as Path<FlightFormData>}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              value={
                (field.value as string) ||
                new Date().toISOString().split("T")[0]
              }
              type="date"
              className="w-32 p-1 border rounded"
              disabled={
                !editModes[
                  flightAgencySeatsFields[index]?.id || `temp_${index}`
                ]
              }
            />
          )}
        />
      ) : (
        <span>
          {(item as FlightAgencySeatFormData).date
            ? formatDate(
                new Date((item as FlightAgencySeatFormData).date),
                "dd/MM/yyyy"
              )
            : formatDate(new Date(), "dd/MM/yyyy")}
        </span>
      ),
  },
  {
    key: "clientType",
    header: "Type client",
    cell: (_, index) => {
      const isEditMode = editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`];
      
      if (!isEditMode) {
        // Mode lecture
        const seat = flightAgencySeatsFields[index];
        if (seat.isAllAges) {
          return <span>Tous</span>;
        }
        if (seat.ageType) {
          return <span>{formatAgeTypeDisplay?.(seat.ageType) || seat.ageType.label}</span>;
        }
        // Fallback pour les données existantes
        if (seat.ageTypeId) {
          const matchingAgeType = ageTypes.find(at => at.ageTypeId === seat.ageTypeId);
          if (matchingAgeType) {
            return <span>{formatAgeTypeDisplay?.(matchingAgeType.ageType) || matchingAgeType.ageType.label}</span>;
          }
        }
        return <span>-</span>;
      }
      
      // Mode édition
      return (
        <Controller
          name={`${fieldPrefix}.${index}.ageTypeId` as Path<FlightFormData>}
          control={control}
          render={({ field }) => {
            const isAllAges = getValues(`${fieldPrefix}.${index}.isAllAges` as Path<FlightFormData>);
            const currentValue = isAllAges ? "all" : field.value;
            
            return (
              <Select
                {...field}
                value={currentValue as string | number}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "all") {
                    setValue(`${fieldPrefix}.${index}.isAllAges` as Path<FlightFormData>, true);
                    setValue(`${fieldPrefix}.${index}.ageTypeId` as Path<FlightFormData>, undefined);
                  } else {
                    setValue(`${fieldPrefix}.${index}.isAllAges` as Path<FlightFormData>, false);
                    field.onChange(value);
                  }
                }}
                options={[
                  { label: "Tous", value: "all" },
                  ...ageTypes.map((at) => ({
                    label: formatAgeTypeDisplay?.(at.ageType) || at.ageType.label,
                    value: at.ageTypeId,
                  }))
                ]}
                className="w-fit p-2 border rounded"
              />
            );
          }}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <Controller
        name={`${fieldPrefix}.${index}.category` as Path<FlightFormData>}
        control={control}
        render={({ field }) => (
          <Select
            value={String(field.value || "")}
            onChange={field.onChange}
            options={seatCategoryOptions}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "seatClass",
    header: "Classe",
    cell: (_, index) => (
      <Controller
        name={`${fieldPrefix}.${index}.seatClass` as Path<FlightFormData>}
        control={control}
        render={({ field }) => (
          <Select
            value={String(field.value || "")}
            onChange={field.onChange}
            options={seatClassOptions}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Total",
    cell: (_, index) => (
      <TotalPriceCell
        control={control}
        index={index}
        setValue={setValue}
        getValues={getValues}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "basePrice",
    header: "Prix de Base",
    cell: (_, index) => (
      <BasePriceCell
        control={control}
        setValue={setValue}
        getValues={getValues}
        index={index}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "airportTax",
    header: "Taxe Aéroport",
    cell: (_, index) => (
      <Controller
        name={`${fieldPrefix}.${index}.airportTax` as Path<FlightFormData>}
        control={control}
        render={({ field }) => (
          <Input
            value={(field.value as string | number) || ""}
            type="number"
            step="0.01"
            className="w-20 p-1 border rounded"
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            onChange={(e) =>
              field.onChange(
                e.target.value === "" ? "" : parseFloat(e.target.value) || 0
              )
            }
          />
        )}
      />
    ),
  },
  {
    key: "pricePerPax",
    header: "Prix Par Pax",
    cell: (item) =>
      item.basePrice
        ? `${(item.basePrice + item.airportTax).toFixed(2)} €`
        : "-",
  },
  {
    key: "sellingPrice",
    header: "Prix de Vente",
    cell: (_, index) => (
      <Controller
        name={`${fieldPrefix}.${index}.sellingPrice` as Path<FlightFormData>}
        control={control}
        render={({ field }) => (
          <Input
            value={(field.value as string | number) || ""}
            type="number"
            step="0.01"
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            className="w-20 p-1 border rounded"
            onChange={(e) =>
              field.onChange(
                e.target.value === "" ? "" : parseFloat(e.target.value) || 0
              )
            }
          />
        )}
      />
    ),
  },
  {
    key: "quantity",
    header: "Quantité",
    cell: (_, index) => (
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs">Base</span>
          <QuantityBaseCell
            control={control}
            setValue={setValue}
            getValues={getValues}
            index={index}
            fieldPrefix={fieldPrefix}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs">Max</span>
          <QuantityMaxCell
            control={control}
            index={index}
            fieldPrefix={fieldPrefix}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
          />
        </div>
      </div>
    ),
  },
  {
    key: "seatPlan",
    header: "Plan avion",
    cell: () => "🛫",
  },
  {
    key: "baggage",
    header: "Bagages",
    cell: (item, idx) => {
      const handLuggageCount =
        item.baggages
          ?.filter((bag) => bag.baggageType === "handLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;
      const holdLuggageCount =
        item.baggages
          ?.filter((bag) => bag.baggageType === "holdLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;

      return (
        <Button
          type="button"
          variant="transparent"
          onClick={() => {
            setBaggageRow(idx);
          }}
          className="p-0"
        >
          <BaggageSection
            handLuggageCount={handLuggageCount}
            holdLuggageCount={holdLuggageCount}
          />
        </Button>
      );
    },
  },
];

export const renderFields = (
  fields: FieldConfig[],
  register: UseFormRegister<FlightFormData>,
  control: Control<FlightFormData>
) => {
  return fields.map((field) => (
    <div key={field.name}>
      {field.type === "select" ? (
        <Controller
          name={field.name as Path<FlightFormData>}
          control={control}
          rules={{ required: field.required }}
          render={({ field: formField }) => (
            <Select
              options={field.options || []}
              value={(formField.value as string | number) || ""}
              onChange={formField.onChange}
              className="w-full"
            />
          )}
        />
      ) : (
        <Input
          type={field.type}
          {...register(field.name as Path<FlightFormData>, {
            required: field.required,
          })}
          placeholder={field.placeholder}
          className="w-full"
        />
      )}
    </div>
  ));
};

export const seatColumns = ({
  setBaggageRow,
  control,
  editModes,
  setValue,
  getValues,
  seatPurchasesFields,
  ageTypes = [],
  formatAgeTypeDisplay,
}: {
  setBaggageRow: (idx: number) => void;
  control: Control<FlightFormData>;
  editModes: Record<string, boolean>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  seatPurchasesFields: SeatPurchaseItem[];
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
}): Column<SeatPurchaseItem>[] => [
  {
    key: "date",
    header: "Date",
    cell: (item, index) =>
      editModes[seatPurchasesFields[index].id] ? (
        <Controller
          name={`seatPurchases.${index}.date`}
          control={control}
          render={({ field }) => (
            <Input {...field} type="date" className="w-32 p-1 border rounded" />
          )}
        />
      ) : (
        <span>
          {(item as SeatPurchaseItem).date
            ? formatDate(
                new Date((item as SeatPurchaseItem).date),
                "dd/MM/yyyy"
              )
            : formatDate(new Date(), "dd/MM/yyyy")}
        </span>
      ),
  },
  {
    key: "clientType",
    header: "Type client",
    cell: (_, index) => {
      const isEditMode = editModes[seatPurchasesFields[index].id];
      
      if (!isEditMode) {
        // Mode lecture
        const seat = seatPurchasesFields[index];
        if (seat.isAllAges) {
          return <span>Tous</span>;
        }
        if (seat.ageType) {
          return <span>{formatAgeTypeDisplay?.(seat.ageType) || seat.ageType.label}</span>;
        }
        // Fallback pour les données existantes
        if (seat.ageTypeId) {
          const matchingAgeType = ageTypes.find(at => at.ageTypeId === seat.ageTypeId);
          if (matchingAgeType) {
            return <span>{formatAgeTypeDisplay?.(matchingAgeType.ageType) || matchingAgeType.ageType.label}</span>;
          }
        }
        return <span>-</span>;
      }
      
      // Mode édition
      return (
        <Controller
          name={`seatPurchases.${index}.ageTypeId`}
          control={control}
          render={({ field }) => {
            const isAllAges = getValues(`seatPurchases.${index}.isAllAges`);
            const currentValue = isAllAges ? "all" : field.value;
            
            return (
              <Select
                {...field}
                value={currentValue as string | number}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "all") {
                    setValue(`seatPurchases.${index}.isAllAges`, true);
                    setValue(`seatPurchases.${index}.ageTypeId`, undefined);
                  } else {
                    setValue(`seatPurchases.${index}.isAllAges`, false);
                    field.onChange(value);
                  }
                }}
                options={[
                  { label: "Tous", value: "all" },
                  ...ageTypes.map((at) => ({
                    label: formatAgeTypeDisplay?.(at.ageType) || at.ageType.label,
                    value: at.ageTypeId,
                  }))
                ]}
                className="w-fit p-2 border rounded"
              />
            );
          }}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <Controller
        name={`seatPurchases.${index}.category`}
        control={control}
        render={({ field }) => (
          <Select
            {...field}
            options={seatCategoryOptions}
            disabled={!editModes[seatPurchasesFields[index].id]}
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "seatClass",
    header: "Classe",
    cell: (_, index) => (
      <Controller
        name={`seatPurchases.${index}.seatClass`}
        control={control}
        render={({ field }) => (
          <Select
            {...field}
            options={seatClassOptions}
            disabled={!editModes[seatPurchasesFields[index].id]}
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Total",
    cell: (_, index) => (
      <TotalPriceCell
        control={control}
        setValue={setValue}
        getValues={getValues}
        index={index}
        fieldPrefix={"seatPurchases"}
        disabled={!editModes[seatPurchasesFields[index]?.id || `temp_${index}`]}
      />
    ),
  },
  {
    key: "basePrice",
    header: "Prix de Base",
    cell: (_, index) =>
      editModes[seatPurchasesFields[index].id] ? (
        <BasePriceCell
          control={control}
          setValue={setValue}
          getValues={getValues}
          index={index}
          fieldPrefix={"seatPurchases"}
          disabled={
            !editModes[seatPurchasesFields[index]?.id || `temp_${index}`]
          }
        />
      ) : (
        <span>{seatPurchasesFields[index].basePrice != null ? `${seatPurchasesFields[index].basePrice} €` : "-"}</span>
      ),
  },
  {
    key: "airportTax",
    header: "Taxe Aéroport",
    cell: (_, index) =>
      editModes[seatPurchasesFields[index].id] ? (
        <Controller
          name={`seatPurchases.${index}.airportTax`}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              type="number"
              step="0.01"
              className="w-20 p-1 border rounded"
              onChange={(e) =>
                field.onChange(
                  e.target.value === "" ? "" : parseFloat(e.target.value) || 0
                )
              }
            />
          )}
        />
      ) : (
        <span>{seatPurchasesFields[index].airportTax != null ? `${seatPurchasesFields[index].airportTax} €` : "-"}</span>
      ),
  },
  {
    key: "pricePerPax",
    header: "Prix Par Pax",
    cell: (item) =>
      item.basePrice && item.airportTax
        ? `${(item.basePrice + item.airportTax).toFixed(2)} €`
        : "-",
  },
  {
    key: "quantity",
    header: "Nombre places",
    cell: (_, index) =>
      editModes[seatPurchasesFields[index].id] ? (
        <Controller
          name={`seatPurchases.${index}.quantity`}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              type="number"
              className="w-24 p-1 border rounded"
              onChange={(e) => {
                const qty = parseInt(e.target.value, 10) || 1;
                field.onChange(qty);
                const basePrice = Number(
                  getValues(`seatPurchases.${index}.basePrice`) || 0
                );
                setValue(
                  `seatPurchases.${index}.totalPrice`,
                  parseFloat((basePrice * qty).toFixed(2))
                );
              }}
            />
          )}
        />
      ) : (
        <span>{seatPurchasesFields[index].quantity?.toString() ?? "-"}</span>
      ),
  },
  {
    key: "seatPlan",
    header: "Plan avion",
    cell: () => "🛫",
  },
  {
    key: "baggage",
    header: "Bagages",
    cell: (item, idx) => {
      const handLuggageCount =
        item.seatBaggages
          ?.filter((bag) => bag.baggageType === "handLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;
      const holdLuggageCount =
        item.seatBaggages
          ?.filter((bag) => bag.baggageType === "holdLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;

      return (
        <Button
          type="button"
          variant="transparent"
          onClick={() => {
            setBaggageRow(idx);
          }}
          className="p-0"
        >
          <BaggageSection
            handLuggageCount={handLuggageCount}
            holdLuggageCount={holdLuggageCount}
          />
        </Button>
      );
    },
  },
  {
    key: "commissions",
    header: "Rétrocessions",
    cell: () => (
      <div className="flex justify-center gap-1">
        <span>🚨</span>
        <span>🗓️</span>
      </div>
    ),
  },
];

export const saleColumns = ({
  control,
  flightAgencySeatsFields,
  editModes,
  setBaggageRow,
  setValue,
  getValues,
  ageTypes = [],
  formatAgeTypeDisplay,
}: {
  control: Control<FlightFormData>;
  flightAgencySeatsFields: FlightAgencySeatFormData[];
  editModes: Record<string, boolean>;
  setBaggageRow: (idx: number) => void;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
}): Column<FlightAgencySeatFormData>[] => [
  {
    key: "date",
    header: "Date",
    cell: (item, index) =>
      editModes[flightAgencySeatsFields[index].id] ? (
        <Controller
          name={`flightAgencySeats.${index}.date`}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              value={
                (field.value as string) ||
                new Date().toISOString().split("T")[0]
              }
              type="date"
              className="w-32 p-1 border rounded"
              disabled={
                !editModes[
                  flightAgencySeatsFields[index]?.id || `temp_${index}`
                ]
              }
            />
          )}
        />
      ) : (
        <span>
          {(item as FlightAgencySeatFormData).date
            ? formatDate(
                new Date((item as FlightAgencySeatFormData).date),
                "dd/MM/yyyy"
              )
            : formatDate(new Date(), "dd/MM/yyyy")}
        </span>
      ),
  },

  {
    key: "clientType",
    header: "Type client",
    cell: (_, index) => {
      const isEditMode = editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`];
      
      if (!isEditMode) {
        // Mode lecture
        const seat = flightAgencySeatsFields[index];
        if (seat.isAllAges) {
          return <span>Tous</span>;
        }
        if (seat.ageType) {
          return <span>{formatAgeTypeDisplay?.(seat.ageType) || seat.ageType.label}</span>;
        }
        // Fallback pour les données existantes
        if (seat.ageTypeId) {
          const matchingAgeType = ageTypes.find(at => at.ageTypeId === seat.ageTypeId);
          if (matchingAgeType) {
            return <span>{formatAgeTypeDisplay?.(matchingAgeType.ageType) || matchingAgeType.ageType.label}</span>;
          }
        }
        return <span>-</span>;
      }
      
      // Mode édition
      return (
        <Controller
          name={`flightAgencySeats.${index}.ageTypeId`}
          control={control}
          render={({ field }) => {
            const isAllAges = getValues(`flightAgencySeats.${index}.isAllAges`);
            const currentValue = isAllAges ? "all" : field.value;
            
            return (
              <Select
                {...field}
                value={currentValue as string | number}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "all") {
                    setValue(`flightAgencySeats.${index}.isAllAges`, true);
                    setValue(`flightAgencySeats.${index}.ageTypeId`, undefined);
                  } else {
                    setValue(`flightAgencySeats.${index}.isAllAges`, false);
                    field.onChange(value);
                  }
                }}
                options={[
                  { label: "Tous", value: "all" },
                  ...ageTypes.map((at) => ({
                    label: formatAgeTypeDisplay?.(at.ageType) || at.ageType.label,
                    value: at.ageTypeId,
                  }))
                ]}
                className="w-fit p-2 border rounded"
              />
            );
          }}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <Controller
        name={`flightAgencySeats.${index}.category`}
        control={control}
        render={({ field }) => (
          <Select
            {...field}
            value={field.value as string | number}
            options={seatCategoryOptions}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "seatClass",
    header: "Classe",
    cell: (_, index) => (
      <Controller
        name={`flightAgencySeats.${index}.seatClass`}
        control={control}
        render={({ field }) => (
          <Select
            {...field}
            value={field.value as string | number}
            options={seatClassOptions}
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Total",
    cell: (_, index) => (
      <TotalPriceCell
        control={control}
        index={index}
        setValue={setValue}
        getValues={getValues}
        fieldPrefix={"flightAgencySeats"}
        disabled={
          !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "basePrice",
    header: "Prix de Base",
    cell: (_, index) => (
      <BasePriceCell
        control={control}
        setValue={setValue}
        getValues={getValues}
        index={index}
        fieldPrefix={"flightAgencySeats"}
        disabled={
          !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "airportTax",
    header: "Taxe Aéroport",
    cell: (_, index) => (
      <Controller
        name={`flightAgencySeats.${index}.airportTax` as Path<FlightFormData>}
        control={control}
        render={({ field }) => (
          <Input
            {...field}
            value={(field.value as string | number) || ""}
            type="number"
            step="0.01"
            className="w-20 p-1 border rounded"
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
            onChange={(e) =>
              field.onChange(
                e.target.value === "" ? "" : parseFloat(e.target.value) || 0
              )
            }
          />
        )}
      />
    ),
  },
  {
    key: "pricePerPax",
    header: "Prix Par Pax",
    cell: (item) =>
      item.basePrice
        ? `${(item.basePrice + item.airportTax).toFixed(2)} €`
        : "-",
  },
  {
    key: "quantity",
    header: "Quantité",
    cell: (_, index) => (
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs">Base</span>
          <QuantityBaseCell
            control={control}
            setValue={setValue}
            getValues={getValues}
            index={index}
            fieldPrefix="flightAgencySeats"
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs">Max</span>
          <QuantityMaxCell
            control={control}
            index={index}
            fieldPrefix="flightAgencySeats"
            disabled={
              !editModes[flightAgencySeatsFields[index]?.id || `temp_${index}`]
            }
          />
        </div>
      </div>
    ),
  },
  {
    key: "seatPlan",
    header: "Plan avion",
    cell: () => "🛫",
  },
  {
    key: "baggage",
    header: "Bagages",
    cell: (item, idx) => {
      const handLuggageCount =
        item.baggages
          ?.filter((bag) => bag.baggageType === "handLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;
      const holdLuggageCount =
        item.baggages
          ?.filter((bag) => bag.baggageType === "holdLuggage")
          .reduce((acc, bag) => acc + bag.weight, 0) || 0;

      return (
        <Button
          type="button"
          variant="transparent"
          onClick={() => {
            setBaggageRow(idx);
          }}
          className="p-0"
        >
          <BaggageSection
            handLuggageCount={handLuggageCount}
            holdLuggageCount={holdLuggageCount}
          />
        </Button>
      );
    },
  },
];
