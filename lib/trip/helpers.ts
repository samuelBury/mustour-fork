import { TripFormData } from "@/types/trip";
import { formatDateToISO } from "@/utils/date";

const formatTripData = (data: TripFormData) => {
  return {
    ...data,
    trip: {
      ...data.trip,
      startDate: formatDateToISO(new Date(data.trip.startDate)),
      endDate: formatDateToISO(new Date(data.trip.endDate)),
    },
  };
};

export default formatTripData;
