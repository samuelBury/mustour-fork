import { Control, UseFormSetValue, UseFormGetValues } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { TaxCell } from "./TaxCell";
import { useWatchedItem } from "@/hooks/flight/useWatchedItem";

interface WatchedTaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
  setValue?: UseFormSetValue<FlightFormData>;
  getValues?: UseFormGetValues<FlightFormData>;
}

export const WatchedTaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
  setValue,
  getValues,
}: WatchedTaxCellProps) => {
  // Utiliser le hook pour obtenir les valeurs en temps réel
  const watchedItem = useWatchedItem({
    control,
    fieldPrefix,
    index,
    item,
  });

  return (
    <TaxCell
      item={watchedItem}
      index={index}
      control={control}
      fieldPrefix={fieldPrefix}
      purchaseData={purchaseData}
      disabled={disabled}
      setValue={setValue}
      getValues={getValues}
    />
  );
};
