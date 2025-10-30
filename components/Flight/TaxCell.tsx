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

interface TaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
  setValue?: UseFormSetValue<FlightFormData>;
  getValues?: UseFormGetValues<FlightFormData>;
}

export const TaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
  setValue,
  getValues,
}: TaxCellProps) => {
  // Récupérer la taxe d'aéroport depuis les achats si pas encore définie
  const purchaseTax = purchaseData?.getPurchaseCost
    ? purchaseData.getPurchaseCost(
        item.seatClass,
        item.category,
        item.ageTypeId,
        item.isAllAges
      ).tax
    : 0;

  return (
    <Controller
      name={`${fieldPrefix}.${index}.tax` as Path<FlightFormData>}
      control={control}
      render={({ field }) => (
        <Input
          {...field}
          value={
            field.value !== undefined &&
            field.value !== null &&
            field.value !== ""
              ? (field.value as string | number)
              : purchaseTax
          }
          type="number"
          step="0.01"
          className="w-20 p-1 border rounded"
          disabled={disabled}
          onChange={(e) => {
            const newTax =
              e.target.value === "" ? "" : parseFloat(e.target.value);
            field.onChange(newTax);

            // Mise à jour du prix par PAX si setValue et getValues sont disponibles
            if (setValue && getValues && typeof newTax === "number") {
              const basePrice = Number(
                getValues(
                  `${fieldPrefix}.${index}.basePrice` as Path<FlightFormData>
                ) || 0
              );
              setValue(
                `${fieldPrefix}.${index}.pricePerPax` as Path<FlightFormData>,
                parseFloat((basePrice + newTax).toFixed(2))
              );
            }
          }}
        />
      )}
    />
  );
};
