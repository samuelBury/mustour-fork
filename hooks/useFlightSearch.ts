import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  flightSearchSchema,
  FlightSearchFormData,
  TripType,
} from "@/types/reservation/flightSearch";
import { PassengerData } from "@/types/reservation";

interface UseFlightSearchProps {
  initialData?: FlightSearchFormData;
  onSearchDataChange?: (data: FlightSearchFormData) => void;
  passengerData?: PassengerData;
}

export const useFlightSearch = ({
  initialData,
  onSearchDataChange,
  passengerData,
}: UseFlightSearchProps = {}) => {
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
      adults: passengerData?.adults ?? 1,
      childrens: passengerData?.childrens ?? 0,
      childrenAges: passengerData?.childrenAges ?? [],
      babies: passengerData?.babies ?? 0,
      babiesAges: passengerData?.babiesAges ?? [],
      departureDate: "",
      returnDate: "",
    },
  });

  const tripType = watch("tripType");
  const adults = watch("adults");
  const childrens = watch("childrens");
  const childrenAges = watch("childrenAges");
  const babies = watch("babies");
  const babiesAges = watch("babiesAges");

  const notifyChange = () => {
    if (onSearchDataChange) {
      const currentData = getValues();
      onSearchDataChange(currentData);
    }
  };

  const handleAdultsChange = (value: number) => {
    setValue("adults", value, { shouldValidate: true });
    notifyChange();
  };

  const handleChildrenChange = (value: number) => {
    setValue("childrens", value, { shouldValidate: true });

    // Adjust childrenAges array based on new children count
    const currentAges = childrenAges || [];
    if (value > currentAges.length) {
      // Add new age slots (default to 0)
      const newAges = [
        ...currentAges,
        ...Array(value - currentAges.length).fill(0),
      ];
      setValue("childrenAges", newAges, { shouldValidate: true });
    } else if (value < currentAges.length) {
      // Remove excess age slots
      setValue("childrenAges", currentAges.slice(0, value), {
        shouldValidate: true,
      });
    }
    notifyChange();
  };

  const handleBabiesChange = (value: number) => {
    setValue("babies", value, { shouldValidate: true });

    // Adjust childrenAges array based on new children count
    const currentAges = babiesAges || [];
    if (value > currentAges.length) {
      // Add new age slots (default to 0)
      const newAges = [
        ...currentAges,
        ...Array(value - currentAges.length).fill(0),
      ];
      setValue("babiesAges", newAges, { shouldValidate: true });
    } else if (value < currentAges.length) {
      // Remove excess age slots
      setValue("babiesAges", currentAges.slice(0, value), {
        shouldValidate: true,
      });
    }
    notifyChange();
  };

  const handleBabyAgeChange = (index: number, age: number) => {
    const newAges = [...(babiesAges || [])];
    newAges[index] = age;
    setValue("babiesAges", newAges, { shouldValidate: true });
    notifyChange();
  };

  const handleChildAgeChange = (index: number, age: number) => {
    const newAges = [...(childrenAges || [])];
    newAges[index] = age;
    setValue("childrenAges", newAges, { shouldValidate: true });
    notifyChange();
  };

  const handleTripTypeChange = (type: TripType) => {
    setValue("tripType", type, { shouldValidate: true });
    if (type === "ALLER_SIMPLE") {
      setValue("returnDate", "", { shouldValidate: true });
    }
    notifyChange();
  };

  const onSubmit = (data: FlightSearchFormData) => {
    // This will be used later when implementing the search functionality
    console.log("Flight search data:", data);
  };

  const getFormData = (): FlightSearchFormData => {
    return getValues();
  };

  return {
    register,
    handleSubmit: handleSubmit(onSubmit),
    errors,
    tripType,
    adults,
    childrens,
    childrenAges,
    babies,
    babiesAges,
    handleAdultsChange,
    handleBabiesChange,
    handleBabyAgeChange,
    handleChildrenChange,
    handleChildAgeChange,
    handleTripTypeChange,
    setValue,
    getFormData,
    notifyChange,
  };
};
