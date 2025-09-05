import { useCallback, useMemo } from "react";
import { PricingDate } from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";

// ========================================
// HOOKS pour gérer les dates avec changement de vue
// ========================================

// Extended type to handle dates from useSalePricingFromPurchase
type ExtendedPricingDate =
  | PricingDate
  | {
      id: string;
      date: Date;
      isActive: boolean;
      hasData?: boolean;
      type: "purchase" | "allotment";
      readonly?: true;
    };

type DateHook = {
  dates: ExtendedPricingDate[];
  activeDateId: string | null;
  activeDate?: ExtendedPricingDate;
  selectDate: (id: string) => void;
  markDateAsHavingData: (id: string) => void;
};

export const useWrappedDates = (
  activeTab: PricingType,
  purchaseDates: DateHook | ReturnType<typeof import('@/hooks/usePricingDates').usePricingDates>,
  allotmentDates: DateHook | ReturnType<typeof import('@/hooks/usePricingDates').usePricingDates>,
  saleDatesFromPurchase: DateHook | ReturnType<typeof import('@/hooks/hosting/useSalePricingFromPurchase').useSalePricingFromPurchase>,
  purchaseDatesData: PricingDate[],
  setViewMode: (mode: "dates" | "pricing") => void
) => {
  // === Wrapper pour changer de vue lors de la sélection ===
  const wrapWithViewChange = useCallback(
    <T extends { selectDate: (id: string) => void }>(dateHook: T): T => ({
      ...dateHook,
      selectDate: (id: string) => {
        dateHook.selectDate(id);
        if (id) setViewMode("pricing");
      },
    }),
    [setViewMode]
  );

  // === Hooks de dates wrappés séparément ===
  const purchaseDatesWrapped = useMemo(
    () => wrapWithViewChange(purchaseDates as DateHook),
    [purchaseDates, wrapWithViewChange]
  );

  const allotmentDatesWrapped = useMemo(
    () => wrapWithViewChange(allotmentDates as DateHook),
    [allotmentDates, wrapWithViewChange]
  );

  const saleDatesWrapped = useMemo(
    () => wrapWithViewChange(saleDatesFromPurchase as DateHook),
    [saleDatesFromPurchase, wrapWithViewChange]
  );

  // === Sélection du hook selon l'onglet actif ===
  const getCurrentDatesHook = useCallback((): DateHook | null => {
    if (activeTab === PricingType.PURCHASE) return purchaseDatesWrapped;
    if (activeTab === PricingType.ALLOTMENT) return allotmentDatesWrapped;
    if (activeTab === PricingType.SALE && purchaseDatesData?.length > 0)
      return saleDatesWrapped;
    return null;
  }, [
    activeTab,
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    purchaseDatesData,
  ]);

  const currentPricingDate = useMemo(() => {
    const hook = getCurrentDatesHook();
    const dateId = hook?.activeDateId;
    const date = hook?.dates.find((d) => d.id === dateId);
    return {
      dateId,
      date: date && 'date' in date && date.date instanceof Date ? date.date.toISOString() : undefined,
    };
  }, [getCurrentDatesHook]);

  const isSaleFromPurchase =
    activeTab === PricingType.SALE &&
    purchaseDatesData &&
    purchaseDatesData.length > 0 &&
    !!saleDatesWrapped?.activeDateId;

  return {
    purchaseDatesWrapped,
    allotmentDatesWrapped,
    saleDatesWrapped,
    getCurrentDatesHook,
    currentPricingDate,
    isSaleFromPurchase,
  };
};
