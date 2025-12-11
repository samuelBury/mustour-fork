import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  flightSearchSchema,
  FlightSearchFormData,
  FlightSearchResponse,
  TripType,
} from "@/types/reservation/flightSearch";
import { Passenger } from "@/types/reservation";
import { toast } from "@/components/ui/use-toast";

interface UseFlightSearchProps {
  initialData?: FlightSearchFormData;
  onSearchDataChange?: (data: FlightSearchFormData) => void;
  passengers?: Passenger[];
  tripId?: string;
}

export const useFlightSearch = ({
  initialData,
  onSearchDataChange,
  passengers,
  tripId,
}: UseFlightSearchProps = {}) => {
  const [searchResults, setSearchResults] =
    useState<FlightSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Derive passenger counts from passengers array
  const passengerCounts = {
    adults: passengers?.filter((p) => p.type === "adult").length ?? 0,
    childrens: passengers?.filter((p) => p.type === "child").length ?? 0,
    babies: passengers?.filter((p) => p.type === "baby").length ?? 0,
  };
  const childrenAgesFromData =
    passengers
      ?.filter((p) => p.type === "child")
      .map((p) => p.age ?? 0) ?? [];
  const babiesAgesFromData =
    passengers
      ?.filter((p) => p.type === "baby")
      .map((p) => p.age ?? 0) ?? [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FlightSearchFormData>({
    resolver: zodResolver(flightSearchSchema),
    defaultValues: initialData || {
      departure: "",
      arrival: "",
      return: "",
      returnArrival: "",
      tripType: null,
      adults: passengerCounts.adults || 1,
      childrens: passengerCounts.childrens,
      childrenAges: childrenAgesFromData,
      babies: passengerCounts.babies,
      babiesAges: babiesAgesFromData,
      departureDate: "",
      returnDate: "",
    },
  });

  const tripType = watch("tripType");

  const notifyChange = () => {
    if (onSearchDataChange) {
      const currentData = getValues();
      onSearchDataChange(currentData);
    }
  };

  const handleTripTypeChange = (type: TripType) => {
    setValue("tripType", type, { shouldValidate: true });
    if (type === "ALLER_SIMPLE") {
      setValue("returnDate", "", { shouldValidate: true });
    }
    notifyChange();
  };

  const onSubmit = async (data: FlightSearchFormData) => {
    setIsLoading(true);
    try {
      // Use passenger counts from global passengers instead of form state
      const requestBody = {
        ...data,
        adults: passengerCounts.adults || 1,
        childrens: passengerCounts.childrens,
        childrenAges: childrenAgesFromData,
        babies: passengerCounts.babies,
        babiesAges: babiesAgesFromData,
        tripId,
      };

      const response = await fetch("/api/reservation/flight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la recherche");
      }

      const responseData = await response.json();
      console.log("responseData", responseData);
      setSearchResults(responseData);
    } catch (error) {
      console.error("Erreur lors de la recherche de vols:", error);
      setSearchResults(null);
      toast({
        title: "Erreur",
        description: "Impossible de rechercher les vols",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getFormData = (): FlightSearchFormData => {
    return getValues();
  };

  return {
    register,
    handleSubmit: handleSubmit(onSubmit),
    errors,
    tripType,
    handleTripTypeChange,
    setValue,
    getFormData,
    notifyChange,
    searchResults,
    isLoading,
  };
};
