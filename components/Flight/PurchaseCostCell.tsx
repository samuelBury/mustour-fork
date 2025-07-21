import { FlightAgencySeatFormData } from "@/types/flight";
import { SeatPurchaseData } from "@/types/seatPurchase";

interface PurchaseCostCellProps {
  item: FlightAgencySeatFormData;
  purchaseData?: SeatPurchaseData;
}

export const PurchaseCostCell = ({
  item,
  purchaseData,
}: PurchaseCostCellProps) => {
  if (!purchaseData?.getPurchaseCost) return <span>-</span>;

  const cost = purchaseData.getPurchaseCost(
    item.seatClass,
    item.category,
    item.ageTypeId,
    item.isAllAges
  );

  return (
    <div className="flex items-center gap-1">
      <span className="text-xs" title={`Match: ${cost.matchType}`}></span>
      <span>{cost.totalCost.toFixed(2)} €</span>
    </div>
  );
};
