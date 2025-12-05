import { useState, useCallback } from "react";
import {
  ManualHotelSearchResult,
  HotelRoomConfig,
} from "@/types/reservation/hotelSearch";

interface SearchCriteria {
  hotelName?: string;
  rating?: number;
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
}

interface UseManualRoomSearchReturn {
  searchResults: ManualHotelSearchResult[] | null;
  isLoading: boolean;
  error: string | null;
  search: (criteria: SearchCriteria, room: HotelRoomConfig) => Promise<ManualHotelSearchResult[] | null>;
  reset: () => void;
}

export const useManualRoomSearch = (): UseManualRoomSearchReturn => {
  const [searchResults, setSearchResults] = useState<
    ManualHotelSearchResult[] | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (criteria: SearchCriteria, room: HotelRoomConfig): Promise<ManualHotelSearchResult[] | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/reservation/hosting/manual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...criteria,
            room,
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Erreur lors de la recherche");
        }

        setSearchResults(data.data);
        return data.data;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        setSearchResults(null);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setSearchResults(null);
    setError(null);
  }, []);

  return {
    searchResults,
    isLoading,
    error,
    search,
    reset,
  };
};
