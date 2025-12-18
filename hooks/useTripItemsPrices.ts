import { useMemo } from "react";
import useSWR from "swr";
import { TripDataFromServer } from "@/lib/trip/helpers";
import { FlightSeatPrice } from "@/types/reservation/flightSearch";

interface UseTripItemsPricesOptions {
  tripData: TripDataFromServer | null | undefined;
}

const fetcher = async (
  url: string
): Promise<Record<string, FlightSeatPrice[]>> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Erreur lors de la récupération des prix");
  }
  return response.json();
};

export const useTripItemsPrices = ({ tripData }: UseTripItemsPricesOptions) => {
  // Extract all flight and transfer IDs from trip data
  const allIds = useMemo(() => {
    if (!tripData) return [];

    const flightIds = tripData.flights?.map((f) => f.flightId) || [];
    const transferIds = tripData.transfers?.map((t) => t.transfertId) || [];

    return [...flightIds, ...transferIds].filter(Boolean);
  }, [tripData]);

  const shouldFetch = allIds.length > 0;
  const url = shouldFetch ? `/api/flight/prices?ids=${allIds.join(",")}` : null;

  const {
    data: pricesByItemId,
    error,
    isLoading,
  } = useSWR<Record<string, FlightSeatPrice[]>>(url, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });

  const getPricesForItem = (itemId: string): FlightSeatPrice[] => {
    console.log("🔍 getPricesForItem appelé avec itemId:", itemId);
    console.log("📊 Prix trouvés:", pricesByItemId?.[itemId] || []);
    return pricesByItemId?.[itemId] || [];
  };

  console.log("💰 pricesByItemId complet:", pricesByItemId);
  console.log("🎫 IDs recherchés:", allIds);

  return {
    pricesByItemId: pricesByItemId || {},
    getPricesForItem,
    isLoading,
    error,
  };
};
