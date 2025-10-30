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
import { seatCategoryOptions, SeatPurchaseItem } from "@/types/seatPurchase";
import Button from "@/components/Button";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import type { AgeType, FlightAgeType } from "@/types";
import Image from "../Image/Image";
import { WatchedPurchaseCostCell } from "./WatchedPurchaseCostCell";
import { WatchedTaxCell } from "./WatchedTaxCell";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { ParamSettingLink } from "@/components/Links";
import { WatchedPriceByPaxCell } from "./WatchedPriceByPaxCell";
import { currencyOptions } from "@/app/constants/currencies";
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

export const transportClasses = [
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
    name: "departureLocation",
    label: "Aéroport de Départ",
    placeholder: "Charles de Gaulle",
    type: "text",
  },
  {
    name: "departureLocationIATA",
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
    name: "arrivalLocation",
    label: "Aéroport d'Arrivée",
    placeholder: "Fiumicino",
    type: "text",
    required: true,
  },
  {
    name: "arrivalLocationIATA",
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
    name: "transportNumber",
    label: "Numéro du vol",
    placeholder: "AF1234",
    type: "text",
  },
  {
    name: "transportCompany",
    label: "Compagnie aérienne",
    placeholder: "Air France",
    type: "text",
  },
  {
    name: "transportType",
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
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases" | "transportAgencySeats";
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
  const tax = Number(getValues(`${prefix}.${index}.tax`) || 0);

  const onTotalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTotal = parseFloat(e.target.value);
    const newBase = quantity > 0 ? newTotal / quantity : 0;
    setValue(`${prefix}.${index}.basePrice`, parseFloat(newBase.toFixed(2)));
    setValue(`${prefix}.${index}.totalPrice`, newTotal);
    setValue(`${prefix}.${index}.pricePerPax`, newBase + tax);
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
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases" | "transportAgencySeats";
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
              // Mise à jour du prix par PAX
              const tax = Number(getValues(`${fieldPrefix}.${index}.tax`) || 0);
              setValue(
                `${fieldPrefix}.${index}.pricePerPax`,
                parseFloat((bp + tax).toFixed(2))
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
  fieldPrefix: AllotmentFieldPrefix | "transportAgencySeats";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.quantityBase`}
      control={control}
      render={({ field }) => {
        return (
          <Input
            {...field}
            type="number"
            className="w-20 p-1 border rounded"
            disabled={disabled}
            onChange={(e) => {
              const basePrice = Number(
                getValues(`${fieldPrefix}.${index}.basePrice`) || 0
              );
              const qty = parseInt(e.target.value, 10) || 1;
              field.onChange(qty);
              console.log("basePrice", basePrice, qty);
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
  fieldPrefix: AllotmentFieldPrefix | "transportAgencySeats";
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

const ClientTypeCell = ({
  control,
  index,
  fieldPrefix,
  disabled,
  setValue,
  getValues,
  ageTypes,
  formatAgeTypeDisplay,
}: {
  control: Control<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases";
  disabled?: boolean;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  ageTypes: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.ageTypeId`}
      control={control}
      render={({ field }) => {
        const isAllAges = getValues(`${fieldPrefix}.${index}.isAllAges`);
        const currentValue = isAllAges ? "all" : field.value;

        return (
          <div className="flex flex-col items-center gap-1">
            <ParamSettingLink className="self-end" />
            <Select
              {...field}
              value={currentValue as string | number}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "all") {
                  setValue(`${fieldPrefix}.${index}.isAllAges`, true);
                  setValue(`${fieldPrefix}.${index}.ageTypeId`, undefined);
                } else {
                  setValue(`${fieldPrefix}.${index}.isAllAges`, false);
                  field.onChange(value);
                }
              }}
              disabled={disabled}
              options={[
                { label: "Tous", value: "all" },
                ...ageTypes.map((at) => ({
                  label: formatAgeTypeDisplay?.(at.ageType) || at.ageType.label,
                  value: at.ageTypeId,
                })),
              ]}
              className="w-fit p-2 border rounded"
            />
          </div>
        );
      }}
    />
  );
};

const PlanCell = () => {
  return (
    <Image
      src="/images/only-plane.png"
      alt="Plan"
      width={40}
      height={40}
      className="w-10 h-10"
    />
  );
};

const CurrencyCell = ({
  control,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases" | "transportAgencySeats";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.currency` as Path<FlightFormData>}
      control={control}
      render={({ field }) => (
        <Select
          {...field}
          value={(field.value as string) || "EUR"}
          options={currencyOptions}
          disabled={disabled}
          className="w-fit p-2 border rounded"
        />
      )}
    />
  );
};

const CategoryCell = ({
  control,
  index,
  fieldPrefix,
  disabled,
}: {
  control: Control<FlightFormData>;
  index: number;
  fieldPrefix: AllotmentFieldPrefix | "seatPurchases";
  disabled?: boolean;
}) => {
  return (
    <Controller
      name={`${fieldPrefix}.${index}.category`}
      control={control}
      render={({ field }) => (
        <Select
          {...field}
          value={field.value as string | number}
          options={seatCategoryOptions}
          disabled={disabled}
          className="w-fit p-2 border rounded"
        />
      )}
    />
  );
};

export type AllotmentFieldPrefix =
  | "transportAgencySeatsAllotment"
  | "transportAgencySeats"
  | `allotmentAgencies.${number}.transportAgencySeats`;

export const allotmentColumns = ({
  control,
  transportAgencySeatsFields,
  editModes,
  setBaggageRow,
  fieldPrefix = "transportAgencySeatsAllotment",
  setValue,
  getValues,
  ageTypes = [],
  formatAgeTypeDisplay,
  purchaseData,
  reservationClasses,
}: {
  control: Control<FlightFormData>;
  transportAgencySeatsFields: FlightAgencySeatFormData[];
  editModes: Record<string, boolean>;
  setBaggageRow: (idx: number) => void;
  fieldPrefix?: AllotmentFieldPrefix;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
  purchaseData?: SeatPurchaseData;
  reservationClasses?: { label: string; value: string }[];
}): Column<FlightAgencySeatFormData>[] => [
  {
    key: "formatedDate",
    header: "Date",
    cell: (item, index) =>
      editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`] ? (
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
                  transportAgencySeatsFields[index]?.id || `temp_${index}`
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
      return (
        <ClientTypeCell
          control={control}
          index={index}
          fieldPrefix={fieldPrefix}
          setValue={setValue}
          getValues={getValues}
          ageTypes={ageTypes}
          disabled={
            !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
          }
          formatAgeTypeDisplay={formatAgeTypeDisplay}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <CategoryCell
        control={control}
        index={index}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "currency",
    header: "Devise",
    cell: (_, index) => (
      <CurrencyCell
        control={control}
        index={index}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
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
            options={reservationClasses || []}
            disabled={
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Global",
    cell: (_, index) => (
      <TotalPriceCell
        control={control}
        index={index}
        setValue={setValue}
        getValues={getValues}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "basePrice",
    header: "Prix de Base H.T",
    cell: (_, index) => (
      <BasePriceCell
        control={control}
        setValue={setValue}
        getValues={getValues}
        index={index}
        fieldPrefix={fieldPrefix}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "tax",
    header: "Taxe Aéroport",
    cell: (item, index) => (
      <WatchedTaxCell
        item={item}
        index={index}
        control={control}
        fieldPrefix={fieldPrefix}
        purchaseData={purchaseData}
        setValue={setValue}
        getValues={getValues}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "pricePerPax",
    header: "Prix par PAX",
    cell: (item, index) => (
      <WatchedPriceByPaxCell
        item={item}
        index={index}
        control={control}
        fieldPrefix={fieldPrefix}
        setValue={setValue}
        getValues={getValues}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },

  {
    key: "purchaseCost",
    header: "Prix d'achat",
    cell: (item, index) => (
      <WatchedPurchaseCostCell
        item={item}
        index={index}
        control={control}
        fieldPrefix={fieldPrefix}
        purchaseData={purchaseData}
      />
    ),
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
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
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
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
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
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
            }
          />
        </div>
      </div>
    ),
  },
  {
    key: "seatPlan",
    header: "Plan avion",
    cell: () => <PlanCell />,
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
  reservationClasses,
}: {
  setBaggageRow: (idx: number) => void;
  control: Control<FlightFormData>;
  editModes: Record<string, boolean>;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  seatPurchasesFields: SeatPurchaseItem[];
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
  reservationClasses?: { label: string; value: string }[];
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
      return (
        <ClientTypeCell
          control={control}
          index={index}
          fieldPrefix={"seatPurchases"}
          setValue={setValue}
          getValues={getValues}
          ageTypes={ageTypes}
          disabled={
            !editModes[seatPurchasesFields[index]?.id || `temp_${index}`]
          }
          formatAgeTypeDisplay={formatAgeTypeDisplay}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <CategoryCell
        control={control}
        index={index}
        fieldPrefix={"seatPurchases"}
        disabled={!editModes[seatPurchasesFields[index].id]}
      />
    ),
  },
  {
    key: "currency",
    header: "Devise",
    cell: (_, index) => (
      <CurrencyCell
        control={control}
        index={index}
        fieldPrefix={"seatPurchases"}
        disabled={!editModes[seatPurchasesFields[index].id]}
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
            options={reservationClasses || []}
            disabled={!editModes[seatPurchasesFields[index].id]}
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Global",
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
    header: "Prix de Base H.T",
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
        <span>
          {seatPurchasesFields[index].basePrice != null
            ? `${seatPurchasesFields[index].basePrice} €`
            : "-"}
        </span>
      ),
  },
  {
    key: "tax",
    header: "Taxe Aéroport",
    cell: (_, index) =>
      editModes[seatPurchasesFields[index].id] ? (
        <Controller
          name={`seatPurchases.${index}.tax`}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              type="number"
              step="0.01"
              className="w-20 p-1 border rounded"
              onChange={(e) => {
                const newTax =
                  e.target.value === "" ? "" : parseFloat(e.target.value) || 0;
                field.onChange(newTax);

                // Mise à jour du prix par PAX
                if (typeof newTax === "number") {
                  const basePrice = Number(
                    getValues(`seatPurchases.${index}.basePrice`) || 0
                  );
                  setValue(
                    `seatPurchases.${index}.pricePerPax`,
                    parseFloat((basePrice + newTax).toFixed(2))
                  );
                }
              }}
            />
          )}
        />
      ) : (
        <span>
          {seatPurchasesFields[index].tax != null
            ? `${seatPurchasesFields[index].tax} €`
            : "-"}
        </span>
      ),
  },
  {
    key: "pricePerPax",
    header: "Prix par PAX",
    cell: (item, index) => (
      <WatchedPriceByPaxCell
        control={control}
        item={item}
        index={index}
        setValue={setValue}
        getValues={getValues}
        fieldPrefix={"seatPurchases"}
        disabled={!editModes[seatPurchasesFields[index]?.id || `temp_${index}`]}
      />
    ),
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
    cell: () => <PlanCell />,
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
  transportAgencySeatsFields,
  editModes,
  setBaggageRow,
  setValue,
  getValues,
  ageTypes = [],
  formatAgeTypeDisplay,
  purchaseData,
  reservationClasses,
}: {
  control: Control<FlightFormData>;
  transportAgencySeatsFields: FlightAgencySeatFormData[];
  editModes: Record<string, boolean>;
  setBaggageRow: (idx: number) => void;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
  ageTypes?: FlightAgeType[];
  formatAgeTypeDisplay?: (ageType: AgeType) => string;
  purchaseData?: SeatPurchaseData;
  reservationClasses?: { label: string; value: string }[];
}): Column<FlightAgencySeatFormData>[] => [
  {
    key: "date",
    header: "Date",
    cell: (item, index) =>
      editModes[transportAgencySeatsFields[index].id] ? (
        <Controller
          name={`transportAgencySeats.${index}.date`}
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
                  transportAgencySeatsFields[index]?.id || `temp_${index}`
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
      return (
        <ClientTypeCell
          control={control}
          index={index}
          fieldPrefix={"transportAgencySeats"}
          setValue={setValue}
          getValues={getValues}
          ageTypes={ageTypes}
          disabled={
            !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
          }
          formatAgeTypeDisplay={formatAgeTypeDisplay}
        />
      );
    },
  },
  {
    key: "category",
    header: "Catégorie",
    cell: (_, index) => (
      <CategoryCell
        control={control}
        index={index}
        fieldPrefix={"transportAgencySeats"}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "currency",
    header: "Devise",
    cell: (_, index) => (
      <CurrencyCell
        control={control}
        index={index}
        fieldPrefix={"transportAgencySeats"}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "seatClass",
    header: "Classe",
    cell: (_, index) => (
      <Controller
        name={`transportAgencySeats.${index}.seatClass`}
        control={control}
        render={({ field }) => (
          <Select
            {...field}
            value={field.value as string | number}
            options={reservationClasses || []}
            disabled={
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
            }
            className="w-fit p-2 border rounded"
          />
        )}
      />
    ),
  },
  {
    key: "totalPrice",
    header: "Prix Global",
    cell: (_, index) => (
      <TotalPriceCell
        control={control}
        index={index}
        setValue={setValue}
        getValues={getValues}
        fieldPrefix={"transportAgencySeats"}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "basePrice",
    header: "Prix de Base H.T",
    cell: (_, index) => (
      <BasePriceCell
        control={control}
        setValue={setValue}
        getValues={getValues}
        index={index}
        fieldPrefix={"transportAgencySeats"}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "tax",
    header: "Taxe Aéroport",
    cell: (item, index) => (
      <WatchedTaxCell
        item={item}
        index={index}
        control={control}
        fieldPrefix="transportAgencySeats"
        purchaseData={purchaseData}
        setValue={setValue}
        getValues={getValues}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },
  {
    key: "pricePerPax",
    header: "Prix par PAX",
    cell: (item, index) => (
      <WatchedPriceByPaxCell
        item={item}
        index={index}
        control={control}
        fieldPrefix={"transportAgencySeats"}
        getValues={getValues}
        setValue={setValue}
        disabled={
          !editModes[transportAgencySeatsFields[index]?.id || `temp_${index}`]
        }
      />
    ),
  },

  {
    key: "purchaseCost",
    header: "Prix d'achat",
    cell: (item, index) => (
      <WatchedPurchaseCostCell
        item={item}
        index={index}
        control={control}
        fieldPrefix="transportAgencySeats"
        purchaseData={purchaseData}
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
            fieldPrefix="transportAgencySeats"
            disabled={
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs">Max</span>
          <QuantityMaxCell
            control={control}
            index={index}
            fieldPrefix="transportAgencySeats"
            disabled={
              !editModes[
                transportAgencySeatsFields[index]?.id || `temp_${index}`
              ]
            }
          />
        </div>
      </div>
    ),
  },
  {
    key: "seatPlan",
    header: "Plan avion",
    cell: () => <PlanCell />,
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
