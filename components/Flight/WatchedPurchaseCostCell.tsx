import { Control } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";
import { PurchaseCostCell } from "./PurchaseCostCell";
import { useWatchedItem } from "@/hooks/flight/useWatchedItem";

interface WatchedPurchaseCostCellProps {
  item: FlightAgencySeatFormData;
  index: number;
  control: Control<FlightFormData>;
  fieldPrefix: string;
  purchaseData?: SeatPurchaseData;
}

export const WatchedPurchaseCostCell = ({
  item,
  index,
  control,
  fieldPrefix,
  purchaseData,
}: WatchedPurchaseCostCellProps) => {
  // Utiliser le hook pour obtenir les valeurs en temps réel
  const watchedItem = useWatchedItem({
    control,
    fieldPrefix,
    index,
    item,
  });

  return <PurchaseCostCell item={watchedItem} purchaseData={purchaseData} />;
};