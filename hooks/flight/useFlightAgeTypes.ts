import useSWR from "swr";
import { AgeType } from "@/types";

interface FlightAgeType {
  id: string;
  flightId: string;
  ageTypeId: string;
  order: number;
  isActive: boolean;
  ageType: AgeType;
}

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch");
  }
  return response.json();
};

export const useFlightAgeTypes = (flightId: string | undefined) => {
  const { data, error, isLoading, mutate } = useSWR<FlightAgeType[]>(
    flightId ? `/api/flights/${flightId}/age-types` : null,
    fetcher
  );

  return {
    ageTypes: data || [],
    isLoading,
    error,
    mutate,
  };
};

// Utilitaire pour formater l'affichage des types d'âge
export const formatAgeTypeDisplay = (ageType: AgeType): string => {
  if (ageType.baseType === "adult") {
    return "Adulte";
  }
  return `${ageType.label} (${ageType.minAge} - ${ageType.maxAge} ans)`;
};
