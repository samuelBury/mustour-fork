import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  HotelSearchFormData,
  HotelRoomConfig,
  hotelSearchSchema,
  HotelSearchResponse,
} from "@/types/reservation/hotelSearch";

interface UseHotelSearchProps {
  initialData?: HotelSearchFormData;
  onSearchDataChange?: (data: HotelSearchFormData) => void;
}

export const useHotelSearch = ({
  initialData,
  onSearchDataChange,
}: UseHotelSearchProps = {}) => {
  const [searchResults, setSearchResults] =
    useState<HotelSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const defaultRoom: HotelRoomConfig = {
    roomType: "2-Standard",
    adults: 1,
    childrens: 0,
    childrenAges: [],
    babies: 0,
    babiesAges: [],
  };

  const {
    register,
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
          // Ensure at least one room exists
          rooms:
            initialData.rooms.length > 0 ? initialData.rooms : [defaultRoom],
        }
      : {
          hotelName: "",
          rating: 0,
          country: "",
          city: "",
          checkInDate: "",
          checkOutDate: "",
          rooms: [defaultRoom],
        },
  });

  const hotelName = watch("hotelName");
  const rating = watch("rating");
  const country = watch("country");
  const city = watch("city");
  const checkInDate = watch("checkInDate");
  const checkOutDate = watch("checkOutDate");
  const rooms = watch("rooms");

  const notifyChange = () => {
    if (onSearchDataChange) {
      const currentData = getValues();
      onSearchDataChange(currentData);
    }
  };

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

    // If check-out date is before check-in date, clear it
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

  const handleRoomsChange = (newRooms: HotelRoomConfig[]) => {
    // Ensure each room has valid age arrays
    const validatedRooms = newRooms.map((room) => ({
      ...room,
      childrenAges: room.childrenAges.slice(0, room.childrens),
      babiesAges: room.babiesAges.slice(0, room.babies),
    }));

    setValue("rooms", validatedRooms, { shouldValidate: true });
    notifyChange();
  };

  const onSubmit = async (data: HotelSearchFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/reservation/hosting", {
        method: "POST",
        body: JSON.stringify(data),
      });
      const responseData = await response.json();
      console.log("responseData", responseData);
      // responseData.data?.forEach((hotel: any, hotelIndex: number) => {
      //   console.log(`\n=== Hotel ${hotelIndex + 1}: ${hotel.title} ===`);
      //   hotel.periods?.forEach((period: any, periodIndex: number) => {
      //     console.log(`\n  Period ${periodIndex + 1}: ${period.periodName}`);
      //     period.purchaseDates?.forEach(
      //       (purchaseDate: any, pdIndex: number) => {
      //         console.log(`\n    Purchase Date ${pdIndex + 1}:`);
      //         console.log(
      //           "    Best Combinations:",
      //           JSON.stringify(purchaseDate.bestCombinations, null, 2)
      //         );
      //       }
      //     );
      //   });
      // });
      setSearchResults(responseData);
    } catch (error) {
      console.error("Error searching hotels:", error);
      setSearchResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  const getFormData = (): HotelSearchFormData => {
    return getValues();
  };

  return {
    register,
    handleSubmit: handleSubmit(onSubmit),
    errors,
    hotelName,
    rating,
    country,
    city,
    checkInDate,
    checkOutDate,
    rooms,
    handleHotelNameChange,
    handleRatingChange,
    handleCountryChange,
    handleCityChange,
    handleCheckInDateChange,
    handleCheckOutDateChange,
    handleRoomsChange,
    setValue,
    getFormData,
    notifyChange,
    searchResults,
    isLoading,
  };
};
