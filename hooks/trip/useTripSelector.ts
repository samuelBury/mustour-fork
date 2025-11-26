import useSWR from "swr";
import { getTripById } from "@/actions/tripActions";
import { TripDataFromServer } from "@/lib/trip/helpers";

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

const fetcher = async (tripId: string): Promise<TripDataFromServer | null> => {
  const result = await getTripById(tripId);
  if (result.success && result.data) {
    return result.data as TripDataFromServer;
  }
  throw new Error(result.error || "Failed to fetch trip");
};

export const useTripSelector = ({
  tripId,
  onTripLoaded,
}: UseTripSelectorOptions = {}) => {
  const {
    data: tripData,
    error,
    isLoading,
  } = useSWR<TripDataFromServer | null>(
    tripId ? [`/trip/${tripId}`, tripId] : null,
    ([_, id]: [string, string]) => fetcher(id),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      onSuccess: (data) => {
        if (onTripLoaded && data?.trip) {
          onTripLoaded(data.trip as TripData);
        }
      },
    }
  );

  return {
    tripData, // Full TripDataFromServer with flights/transfers/accommodations
    trip: tripData?.trip as TripData | undefined, // Just the Trip for backwards compatibility
    error,
    isLoading,
  };
};