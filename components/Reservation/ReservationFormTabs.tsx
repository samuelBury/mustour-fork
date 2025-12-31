"use client";

import { useState, useCallback } from "react";
import Button from "@/components/Button";
import { Modal } from "../ui/Modal";
import FlightSearchForm from "./FlightSearchForm/Form";
import HotelSearchForm from "./HotelSearchForm";
import { ReservationOrganigramme } from "./ReservationOrganigramme";
import { List, Plane, Building2, MoreHorizontal } from "lucide-react";
import { useMultiRoomHotelSearchContext } from "./HotelSearchForm/MultiRoomHotelSearchContext";
import {
  PassengerInfo,
  FlightPassengerSelection,
  ReservationSelections,
  PassengerDateFilter,
} from "@/types/reservation/passengerSelection";
import { TripDataFromServer } from "@/lib/trip/helpers";

type ReservationTab = "prestations" | "vols" | "hotels" | "autres";

interface TabOption {
  id: ReservationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TAB_OPTIONS: TabOption[] = [
  { id: "prestations", label: "Prestations", icon: List },
  { id: "vols", label: "Vols", icon: Plane },
  { id: "hotels", label: "Hôtels", icon: Building2 },
  { id: "autres", label: "Autres", icon: MoreHorizontal },
];

interface ReservationFormTabsProps {
  tripData: TripDataFromServer | null | undefined;
  passengers: PassengerInfo[];
  passengerSelections: ReservationSelections;
  onPassengerSelectionChange: (
    selection: FlightPassengerSelection,
    type: "flight" | "transfer"
  ) => void;
  passengerDateFilter?: PassengerDateFilter;
}

export function ReservationFormTabs({
  tripData,
  passengers,
  passengerSelections,
  onPassengerSelectionChange,
  passengerDateFilter,
}: ReservationFormTabsProps) {
  const [activeTab, setActiveTab] = useState<ReservationTab>("prestations");
  const { isModalOpen, openModal, closeModal } = useMultiRoomHotelSearchContext();

  // Handle tab change
  const handleTabChange = useCallback(
    (tab: ReservationTab) => {
      if (tab === "hotels") {
        openModal();
      }
      setActiveTab(tab);
    },
    [openModal]
  );

  return (
    <div className="mt-6">
      {/* Main Tabs */}
      <div className="flex gap-3 mb-4">
        {TAB_OPTIONS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="transparent"
            onClick={() => handleTabChange(id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === id
                ? "bg-[#2C4A64] text-white"
                : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </Button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-6">
        {activeTab === "prestations" && (
          <ReservationOrganigramme
            tripData={tripData}
            passengers={passengers}
            selections={passengerSelections}
            onSelectionChange={onPassengerSelectionChange}
            passengerDateFilter={passengerDateFilter}
          />
        )}

        {activeTab === "vols" && (
          <FlightSearchForm
            passengers={passengers}
            passengerSelections={passengerSelections}
            onPassengerSelectionChange={onPassengerSelectionChange}
          />
        )}

        {activeTab === "hotels" && (
          <Modal
            classNames={{
              content: "max-w-[80vw]",
            }}
            isOpen={isModalOpen}
            onClose={closeModal}
            title="Recherche d'hôtels"
          >
            <HotelSearchForm passengers={passengers} />
          </Modal>
        )}

        {activeTab === "autres" && (
          <div className="bg-white rounded-lg p-8 text-center">
            <MoreHorizontal className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-700 mb-2">
              Autres prestations
            </h3>
            <p className="text-sm text-gray-500">
              Les autres prestations seront disponibles prochainement.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
