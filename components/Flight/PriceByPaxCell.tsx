import {
  Controller,
  Control,
  Path,
  UseFormSetValue,
  UseFormGetValues,
} from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import Input from "@/components/Form/Input";

interface PriceByPaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
  setValue?: UseFormSetValue<FlightFormData>;
  getValues?: UseFormGetValues<FlightFormData>;
}

export const PriceByPaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
  setValue,
  getValues,
}: PriceByPaxCellProps) => {
  const basePrice = Number(
    getValues(`${fieldPrefix}.${index}.basePrice` as Path<FlightFormData>) || 0
  );

  const airportTax = Number(
    getValues(`${fieldPrefix}.${index}.airportTax` as Path<FlightFormData>) || 0
  );

  return (
    <Controller
      name={`${fieldPrefix}.${index}.pricePerPax` as Path<FlightFormData>}
      control={control}
      render={({ field }) => (
        <Input
          {...field}
          value={
            field.value !== undefined &&
            field.value !== null &&
            field.value !== ""
              ? (field.value as string | number)
              : basePrice + airportTax
          }
          type="number"
          step="0.01"
          className="w-20 p-1 border rounded"
          disabled={disabled}
          onChange={(e) => {
            const newPrice =
              e.target.value === "" ? "" : parseFloat(e.target.value);
            field.onChange(newPrice);

            // Mise à jour du prix de base si setValue et getValues sont disponibles
            if (setValue && getValues && typeof newPrice === "number") {
              const airportTax = Number(
                getValues(
                  `${fieldPrefix}.${index}.airportTax` as Path<FlightFormData>
                ) || 0
              );
              setValue(
                `${fieldPrefix}.${index}.basePrice` as Path<FlightFormData>,
                parseFloat((newPrice - airportTax).toFixed(2))
              );
            }
          }}
        />
      )}
    />
  );
};
