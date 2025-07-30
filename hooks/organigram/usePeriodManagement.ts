import useSWR from "swr";
import { TripAccommodationPartialPricing } from "@/types/trip";
import { PricingPeriod, PricingSubPeriod } from "@prisma/client";
import { fetcher } from "@/utils/request";

interface PeriodWithSubPeriods extends PricingPeriod {
  subPeriods: PricingSubPeriod[];
}

export const usePeriodManagement = (hostingId: string) => {
  // Récupérer les périodes avec leurs sous-périodes
  const {
    data: periods,
    error,
    isLoading,
  } = useSWR<PeriodWithSubPeriods[]>(
    hostingId ? `/api/hosting/${hostingId}/periods` : null,
    fetcher
  );

  // Recherche par nom
  const searchByName = (term: string) => {
    if (!periods) return [];
    return periods.filter((p) =>
      p.name.toLowerCase().includes(term.toLowerCase())
    );
  };

  // Recherche par date
  const searchByDate = (date: Date) => {
    if (!periods) return [];
    return periods.filter(
      (p) => date >= new Date(p.startDate) && date <= new Date(p.endDate)
    );
  };

  // Toggle tarification partielle pour une sous-période
  const toggleSubPeriodPartial = (
    subPeriodId: string,
    isPartial: boolean,
    currentPartials: TripAccommodationPartialPricing[]
  ): TripAccommodationPartialPricing[] => {
    const existing = currentPartials.find((p) => p.subPeriodId === subPeriodId);

    if (existing) {
      return currentPartials.map((p) =>
        p.subPeriodId === subPeriodId ? { ...p, isPartial } : p
      );
    } else {
      return [
        ...currentPartials,
        {
          id: "",
          tripAccommodationId: "", // sera défini lors de la sauvegarde
          subPeriodId,
          isPartial,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
    }
  };

  // Toggle toutes les sous-périodes d'une période
  const toggleAllSubPeriodsPartial = (
    period: PeriodWithSubPeriods,
    isPartial: boolean,
    currentPartials: TripAccommodationPartialPricing[]
  ): TripAccommodationPartialPricing[] => {
    const subPeriodIds = period.subPeriods.map((sp) => sp.id);
    const filtered = currentPartials.filter(
      (p) => !subPeriodIds.includes(p.subPeriodId)
    );

    if (isPartial) {
      const newPartials = period.subPeriods.map((sp) => ({
        id: "",
        tripAccommodationId: "",
        subPeriodId: sp.id,
        isPartial: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      return [...filtered, ...newPartials];
    }

    return filtered;
  };

  return {
    periods,
    error,
    isLoading,
    searchByName,
    searchByDate,
    toggleSubPeriodPartial,
    toggleAllSubPeriodsPartial,
  };
};
