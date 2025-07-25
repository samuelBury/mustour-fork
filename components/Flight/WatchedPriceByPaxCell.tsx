import { Control, UseFormSetValue, UseFormGetValues } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { PriceByPaxCell } from "./PriceByPaxCell";
import { useWatchedItem } from "@/hooks/flight/useWatchedItem";

interface WatchedPriceByPaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
  setValue?: UseFormSetValue<FlightFormData>;
  getValues?: UseFormGetValues<FlightFormData>;
}

export const WatchedPriceByPaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
  setValue,
  getValues,
}: WatchedPriceByPaxCellProps) => {
  // Utiliser le hook pour obtenir les valeurs en temps réel
  const watchedItem = useWatchedItem({
    control,
    fieldPrefix,
    index,
    item,
  });

  return (
    <PriceByPaxCell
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
