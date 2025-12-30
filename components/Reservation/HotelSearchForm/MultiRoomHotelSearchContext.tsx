"use client";

import { createContext, useContext } from "react";
import { useMultiRoomHotelSearch } from "./useMultiRoomHotelSearch";
import { useHotelSearchFormContext } from "./HotelSearchFormContext";
import { PassengerInfo } from "./types";

type MultiRoomHotelSearchContextType = ReturnType<typeof useMultiRoomHotelSearch>;

interface MultiRoomHotelSearchProviderProps {
  passengers?: PassengerInfo[];
  children: React.ReactNode;
}

const MultiRoomHotelSearchContext = createContext<MultiRoomHotelSearchContextType | null>(
  null
);

export const MultiRoomHotelSearchProvider = ({
  passengers = [],
  children,
}: MultiRoomHotelSearchProviderProps) => {
  // Consomme le contexte parent pour obtenir formState
  const { formState } = useHotelSearchFormContext();

  const hotelSearch = useMultiRoomHotelSearch({
    formData: formState,
    passengers,
  });

  return (
    <MultiRoomHotelSearchContext.Provider value={hotelSearch}>
      {children}
    </MultiRoomHotelSearchContext.Provider>
  );
};

export const useMultiRoomHotelSearchContext = (): MultiRoomHotelSearchContextType => {
  const context = useContext(MultiRoomHotelSearchContext);
  if (!context) {
    throw new Error(
      "useMultiRoomHotelSearchContext must be used within MultiRoomHotelSearchProvider"
    );
  }
  return context;
};
