import { useState, useMemo, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  HotelSearchFormData,
  HotelRoomConfig,
  hotelSearchSchema,
  HotelSearchResponse,
  RoomPassengerAssignment,
  PassengerWithId,
  getPassengerId,
} from "@/types/reservation/hotelSearch";
import { Passenger } from "@/types/reservation";

// Default room configuration (outside hook to avoid recreation on each render)
const DEFAULT_ROOM: HotelRoomConfig = {
  roomType: "2-Standard",
  adults: 1,
  childrens: 0,
  childrenAges: [],
  babies: 0,
  babiesAges: [],
};

interface UseHotelSearchProps {
  initialData?: HotelSearchFormData;
  onSearchDataChange?: (data: HotelSearchFormData) => void;
  passengers?: Passenger[];
}

// Convert Passenger[] to PassengerWithId[] with unique IDs
const convertToPassengersWithId = (
  passengers: Passenger[]
): PassengerWithId[] => {
  const typeCounters: Record<string, number> = { adult: 0, child: 0, baby: 0 };

  return passengers.map((passenger) => {
    const typeIndex = typeCounters[passenger.type] || 0;
    typeCounters[passenger.type] = typeIndex + 1;

    return {
      id: getPassengerId(passenger.type, typeIndex),
      type: passenger.type,
      age: passenger.age,
      firstName: passenger.firstName,
      lastName: passenger.lastName,
      civility: passenger.civility,
    };
  });
};

// Convert room assignments to HotelRoomConfig[] for API
const buildRoomsFromAssignments = (
  assignments: RoomPassengerAssignment[],
  allPassengers: PassengerWithId[]
): HotelRoomConfig[] => {
  return assignments
    .filter((assignment) => assignment.assignedPassengerIds.length > 0)
    .map((assignment) => {
      const assignedPassengers = allPassengers.filter((p) =>
        assignment.assignedPassengerIds.includes(p.id)
      );

      const adults = assignedPassengers.filter((p) => p.type === "adult");
      const children = assignedPassengers.filter((p) => p.type === "child");
      const babies = assignedPassengers.filter((p) => p.type === "baby");

      return {
        roomType: assignment.roomType,
        adults: adults.length,
        childrens: children.length,
        childrenAges: children.map((c) => c.age || 0),
        babies: babies.length,
        babiesAges: babies.map((b) => b.age || 0),
      };
    });
};

export const useHotelSearch = ({
  initialData,
  onSearchDataChange,
  passengers = [],
}: UseHotelSearchProps = {}) => {
  const [searchResults, setSearchResults] =
    useState<HotelSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);

  // Room assignments state (replaces direct rooms management)
  const [roomAssignments, setRoomAssignments] = useState<
    RoomPassengerAssignment[]
  >([
    {
      roomType: "2-Standard",
      assignedPassengerIds: [],
    },
  ]);

  // Convert passengers to PassengerWithId
  const passengersWithId = useMemo(
    () => convertToPassengersWithId(passengers),
    [passengers]
  );

  // Build rooms from assignments for form/API
  const rooms = useMemo(
    () => buildRoomsFromAssignments(roomAssignments, passengersWithId),
    [roomAssignments, passengersWithId]
  );

  const {
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<HotelSearchFormData>({
    resolver: zodResolver(hotelSearchSchema),
    defaultValues: initialData
      ? {
          ...initialData,
          rooms:
            initialData.rooms.length > 0 ? initialData.rooms : [DEFAULT_ROOM],
        }
      : {
          hotelName: "",
          rating: 0,
          country: "",
          city: "",
          checkInDate: "",
          checkOutDate: "",
          rooms: [DEFAULT_ROOM],
        },
  });

  const hotelName = watch("hotelName");
  const rating = watch("rating");
  const country = watch("country");
  const city = watch("city");
  const checkInDate = watch("checkInDate");
  const checkOutDate = watch("checkOutDate");

  const notifyChange = useCallback(() => {
    if (onSearchDataChange) {
      const currentData = getValues();
      // Update rooms in the form data from assignments
      const builtRooms = buildRoomsFromAssignments(
        roomAssignments,
        passengersWithId
      );
      onSearchDataChange({
        ...currentData,
        rooms: builtRooms.length > 0 ? builtRooms : [DEFAULT_ROOM],
      });
    }
  }, [onSearchDataChange, getValues, roomAssignments, passengersWithId]);

  const handleHotelNameChange = (value: string) => {
    setValue("hotelName", value, { shouldValidate: true });
    notifyChange();
  };

  const handleRatingChange = (value: number) => {
    setValue("rating", value, { shouldValidate: true });
    notifyChange();
  };

  const handleCountryChange = (value: string) => {
    setValue("country", value, { shouldValidate: true });
    notifyChange();
  };

  const handleCityChange = (value: string) => {
    setValue("city", value, { shouldValidate: true });
    notifyChange();
  };

  const handleCheckInDateChange = (value: string) => {
    setValue("checkInDate", value, { shouldValidate: true });

    const checkOut = getValues("checkOutDate");
    if (checkOut && new Date(checkOut) <= new Date(value)) {
      setValue("checkOutDate", "", { shouldValidate: false });
    }
    notifyChange();
  };

  const handleCheckOutDateChange = (value: string) => {
    setValue("checkOutDate", value, { shouldValidate: true });
    notifyChange();
  };

  // Handle room assignments change
  const handleAssignmentsChange = useCallback(
    (newAssignments: RoomPassengerAssignment[]) => {
      setRoomAssignments(newAssignments);

      // Update form rooms from assignments
      const builtRooms = buildRoomsFromAssignments(
        newAssignments,
        passengersWithId
      );
      setValue("rooms", builtRooms.length > 0 ? builtRooms : [DEFAULT_ROOM], {
        shouldValidate: true,
      });

      notifyChange();
    },
    [passengersWithId, setValue, notifyChange]
  );

  const onSubmit = async (data: HotelSearchFormData) => {
    setIsLoading(true);
    try {
      // Build rooms from current assignments
      const builtRooms = buildRoomsFromAssignments(
        roomAssignments,
        passengersWithId
      );

      // If no rooms with passengers, use a default
      const finalRooms = builtRooms.length > 0 ? builtRooms : [DEFAULT_ROOM];

      const response = await fetch("/api/reservation/hosting", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          rooms: finalRooms,
        }),
      });
      const responseData = await response.json();
      console.log("responseData", responseData);
      setSearchResults(responseData);
    } catch (error) {
      console.error("Error searching hotels:", error);
      setSearchResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleManualMode = useCallback((value: boolean) => {
    setIsManualMode(value);
    // Reset search results when switching modes
    setSearchResults(null);
  }, []);

  return {
    // Form state (grouped)
    formValues: {
      hotelName,
      rating,
      country,
      city,
      checkInDate,
      checkOutDate,
      rooms,
    },
    // Form handlers (grouped)
    handlers: {
      handleHotelNameChange,
      handleRatingChange,
      handleCountryChange,
      handleCityChange,
      handleCheckInDateChange,
      handleCheckOutDateChange,
      handleAssignmentsChange,
    },
    // Room state
    roomAssignments,
    passengersWithId,
    // Search state
    searchResults,
    isLoading,
    // Manual mode
    isManualMode,
    handleToggleManualMode,
    // Form utilities
    handleSubmit: handleSubmit(onSubmit),
    errors,
  };
};
