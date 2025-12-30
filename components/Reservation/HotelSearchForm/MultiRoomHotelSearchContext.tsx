"use client";

import { createContext, useContext, useState, useCallback } from "react";
import { useMultiRoomHotelSearch } from "./useMultiRoomHotelSearch";
import { useHotelSearchFormContext } from "./HotelSearchFormContext";
import { PassengerInfo } from "./types";
import { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";

type MultiRoomHotelSearchContextType = ReturnType<typeof useMultiRoomHotelSearch> & {
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  validateSelection: (selection: Omit<WizardHotelSelection, "id">) => void;
};

interface MultiRoomHotelSearchProviderProps {
  passengers?: PassengerInfo[];
  onValidateSelection?: (selection: Omit<WizardHotelSelection, "id">) => void;
  children: React.ReactNode;
}

const MultiRoomHotelSearchContext = createContext<MultiRoomHotelSearchContextType | null>(
  null
);

export const MultiRoomHotelSearchProvider = ({
  passengers = [],
  onValidateSelection,
  children,
}: MultiRoomHotelSearchProviderProps) => {
  // Consomme le contexte parent pour obtenir formState
  const { formState } = useHotelSearchFormContext();

  const hotelSearch = useMultiRoomHotelSearch({
    formData: formState,
    passengers,
  });

  // État de la modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fonctions de gestion de la modal
  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  // Fonction de validation qui appelle le callback et ferme la modal
  const validateSelection = useCallback(
    (selection: Omit<WizardHotelSelection, "id">) => {
      onValidateSelection?.(selection);
      closeModal();
    },
    [onValidateSelection, closeModal]
  );

  // Valeur du contexte avec les nouvelles fonctionnalités
  const contextValue: MultiRoomHotelSearchContextType = {
    ...hotelSearch,
    isModalOpen,
    openModal,
    closeModal,
    validateSelection,
  };

  return (
    <MultiRoomHotelSearchContext.Provider value={contextValue}>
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
