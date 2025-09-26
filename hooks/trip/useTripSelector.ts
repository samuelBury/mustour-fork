import useSWR from "swr";
import { getTripById } from "@/actions/tripActions";

interface TripData {
  id: string;
  name: string | null;
  code: string;
  type?: string | null;
  category?: string | null;
  currency: string;
  responsibleName?: string | null;
  createdAt: Date;
  updatedAt: Date;
  organizationId: string;
  responsibleType?: string | null;
  responsibleRole?: string | null;
  responsibleEmail?: string | null;
  responsiblePhone?: string | null;
  city?: string | null;
  country?: string | null;
  startDate: string | Date;
  endDate: string | Date;
  photo?: string | null;
  companyName?: string | null;
}

interface UseTripSelectorOptions {
  tripId?: string | null;
  onTripLoaded?: (trip: TripData) => void;
}

const fetcher = async (tripId: string): Promise<TripData | null> => {
  const result = await getTripById(tripId);
  if (result.success && result.data) {
    // Extract the trip from the result data structure
    const tripData = result.data.trip || result.data;
    return tripData as TripData;
  }
  throw new Error(result.error || "Failed to fetch trip");
};

export const useTripSelector = ({
  tripId,
  onTripLoaded
}: UseTripSelectorOptions = {}) => {
  const { data: trip, error, isLoading } = useSWR<TripData | null>(
    tripId ? [`/trip/${tripId}`, tripId] : null,
    ([_, id]: [string, string]) => fetcher(id),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      onSuccess: (data) => {
        if (onTripLoaded && data) {
          onTripLoaded(data);
        }
      },
    }
  );

  return {
    trip,
    error,
    isLoading,
  };
};