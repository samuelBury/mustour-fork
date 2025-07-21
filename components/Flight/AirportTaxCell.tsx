import { Controller, Control, Path } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import Input from "@/components/Form/Input";

interface AirportTaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
}

export const AirportTaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
}: AirportTaxCellProps) => {
  // Récupérer la taxe d'aéroport depuis les achats si pas encore définie
  const purchaseTax = purchaseData?.getPurchaseCost
    ? purchaseData.getPurchaseCost(
        item.seatClass,
        item.category,
        item.ageTypeId,
        item.isAllAges
      ).airportTax
    : 0;

  return (
    <Controller
      name={`${fieldPrefix}.${index}.airportTax` as Path<FlightFormData>}
      control={control}
      render={({ field }) => (
        <Input
          {...field}
          value={(field.value as string | number) || purchaseTax}
          type="number"
          step="0.01"
          className="w-20 p-1 border rounded"
          disabled={disabled}
          onChange={(e) =>
            field.onChange(
              e.target.value === "" ? "" : parseFloat(e.target.value) || 0
            )
          }
        />
      )}
    />
  );
};