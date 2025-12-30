"use client";

import { createContext, useContext } from "react";
import { useHotelSearchForm } from "./useHotelSearchForm";
import { PassengerInfo } from "./types";
import { MultiRoomHotelSearchProvider } from "./MultiRoomHotelSearchContext";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";

type HotelSearchFormContextType = ReturnType<typeof useHotelSearchForm>;

interface HotelSearchFormProviderProps {
  passengers?: PassengerInfo[];
  initialRoomCount?: number;
  onValidateSelection?: (selection: Omit<WizardHotelSelection, "id">) => void;
  children: React.ReactNode;
}

const HotelSearchFormContext = createContext<HotelSearchFormContextType | null>(
  null
);

export const HotelSearchFormProvider = ({
  passengers = [],
  initialRoomCount = 1,
  onValidateSelection,
  children,
}: HotelSearchFormProviderProps) => {
  const hotelSearchForm = useHotelSearchForm({
    initialRoomCount,
    passengers,
  });

  return (
    <HotelSearchFormContext.Provider value={hotelSearchForm}>
      <MultiRoomHotelSearchProvider
        passengers={passengers}
        onValidateSelection={onValidateSelection}
      >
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
