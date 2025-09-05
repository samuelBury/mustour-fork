import { useMemo, useState } from "react";
import { PricingDate } from "@/types/hostingPricing";

export function useSalePricingFromPurchase(
  purchaseDates: PricingDate[]
) {
  const [activeDateId, setActiveDateId] = useState<string>("");
  const [datesWithData, setDatesWithData] = useState<Set<string>>(new Set());

  const dates = useMemo(() => {
    return purchaseDates.map((date) => ({
      id: `sale-${date.id}`,
      date: new Date(date.date),
      isActive: activeDateId === `sale-${date.id}`,
      hasData: datesWithData.has(`sale-${date.id}`) || date.hasData,
      type: "purchase" as const, // Adding the missing type property - use "purchase" since these are derived from purchase dates
      readonly: true as const,
    }));
  }, [purchaseDates, activeDateId, datesWithData]);

  const activeDate = useMemo(
    () => dates.find((d) => d.id === activeDateId),
    [dates, activeDateId]
  );

  const selectDate = (id: string) => {
    setActiveDateId(id);
  };

  const markDateAsHavingData = (id: string) => {
    setDatesWithData((prev) => new Set(prev).add(id));
  };

  return {
    dates,
    activeDateId,
    activeDate,
    selectDate,
    markDateAsHavingData,
  };
}