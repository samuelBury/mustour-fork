import { Control } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { AirportTaxCell } from "./AirportTaxCell";
import { useWatchedItem } from "@/hooks/flight/useWatchedItem";

interface WatchedAirportTaxCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
  disabled?: boolean;
}

export const WatchedAirportTaxCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
  disabled,
}: WatchedAirportTaxCellProps) => {
  // Utiliser le hook pour obtenir les valeurs en temps réel
  const watchedItem = useWatchedItem({
    control,
    fieldPrefix,
    index,
    item,
  });

  return (
    <AirportTaxCell
      item={watchedItem}
      index={index}
      control={control}
      fieldPrefix={fieldPrefix}
      purchaseData={purchaseData}
      disabled={disabled}
    />
  );
};