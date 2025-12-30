"use client";

import { createContext, useContext } from "react";
import { useHotelSearchForm } from "./useHotelSearchForm";
import { PassengerInfo } from "./types";
import { MultiRoomHotelSearchProvider } from "./MultiRoomHotelSearchContext";

type HotelSearchFormContextType = ReturnType<typeof useHotelSearchForm>;

interface HotelSearchFormProviderProps {
  passengers?: PassengerInfo[];
  initialRoomCount?: number;
  children: React.ReactNode;
}

const HotelSearchFormContext = createContext<HotelSearchFormContextType | null>(
  null
);

export const HotelSearchFormProvider = ({
  passengers = [],
  initialRoomCount = 1,
  children,
}: HotelSearchFormProviderProps) => {
  const hotelSearchForm = useHotelSearchForm({
    initialRoomCount,
    passengers,
  });

  return (
    <HotelSearchFormContext.Provider value={hotelSearchForm}>
      <MultiRoomHotelSearchProvider passengers={passengers}>
        {children}
      </MultiRoomHotelSearchProvider>
    </HotelSearchFormContext.Provider>
  );
};

export const useHotelSearchFormContext = (): HotelSearchFormContextType => {
  const context = useContext(HotelSearchFormContext);
  if (!context) {
    throw new Error(
      "useHotelSearchFormContext must be used within HotelSearchFormProvider"
    );
  }
  return context;
};
