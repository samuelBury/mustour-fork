"use client";

import { useState, useMemo, useCallback } from "react";
import { Building2, ChevronLeft } from "lucide-react";
import Button from "@/components/Button";
import { RoomSlot, PassengerInfo } from "../types";
import {
  HotelWithRooms,
  RoomWithPrices,
} from "@/types/reservation/hotelSearch";
import {
  WizardHotelSelection,
  WizardRoomSelection,
} from "@/types/reservation/wizardHotelSelection";
import { filterRoomsForAllSlots } from "../roomFilterUtils";
import { calculateRoomPriceForPassengers } from "../roomPriceCalculator";
import { StepIndicator } from "./StepIndicator";
import { SlotSection } from "./SlotSection";
import { RoomSelectionSummary } from "./RoomSelectionSummary";
import { calculateNights, getAssignedPassengers } from "./utils";

interface FilteredRoomsDisplayProps {
  /** L'hotel selectionne avec ses chambres */
  hotel: HotelWithRooms;
  /** Slots de chambres avec leurs filtres */
  roomSlots: RoomSlot[];
  /** Liste des passagers pour calculer les prix */
  passengers: PassengerInfo[];
  /** Date d'arrivee (ISO string) */
  checkInDate: string;
  /** Date de depart (ISO string) */
  checkOutDate: string;
  /** Callback quand toutes les chambres sont selectionnees et validees */
  onValidateSelection?: (selection: Omit<WizardHotelSelection, "id">) => void;
}

/**
 * Composant principal affichant les chambres en mode wizard.
 */
const FilteredRoomsDisplay = ({
  hotel,
  roomSlots,
  passengers,
  checkInDate,
  checkOutDate,
  onValidateSelection,
}: FilteredRoomsDisplayProps) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [roomSelections, setRoomSelections] = useState<
    Map<string, RoomWithPrices>
  >(new Map());

  const nights = useMemo(
    () => calculateNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );

  const filteredRoomsPerSlot = useMemo(
    () => filterRoomsForAllSlots(hotel.rooms, roomSlots),
    [hotel.rooms, roomSlots]
  );

  const totalSteps = roomSlots.length;
  const isRecapStep = currentStepIndex >= totalSteps;

  const handleRoomSelect = useCallback(
    (slotId: string, room: RoomWithPrices) => {
      setRoomSelections((prev) => {
        const newMap = new Map(prev);
        newMap.set(slotId, room);
        return newMap;
      });

      if (currentStepIndex < totalSteps) {
        setCurrentStepIndex((prev) => prev + 1);
      }
    },
    [currentStepIndex, totalSteps]
  );

  const handlePrevious = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  const handleModifyFromRecap = useCallback((stepIndex: number) => {
    setCurrentStepIndex(stepIndex);
  }, []);

  const handleValidate = useCallback(() => {
    const wizardRoomSelections: WizardRoomSelection[] = [];
    let totalStayPrice = 0;

    roomSlots.forEach((slot) => {
      const room = roomSelections.get(slot.id);
      if (room) {
        const assignedPassengers = passengers.filter((p) => {
          const passengerId = `${p.type}-${p.index}`;
          return slot.assignedPassengerIds.includes(passengerId);
        });
        const priceCalc = calculateRoomPriceForPassengers(
          room.prices,
          assignedPassengers
        );
        const pricePerNight = priceCalc.totalPerNight;
        const totalPrice = pricePerNight * nights;

        wizardRoomSelections.push({
          slotId: slot.id,
          room,
          assignedPassengerIds: slot.assignedPassengerIds,
          assignedPassengers,
          pricePerNight,
          totalPrice,
        });

        totalStayPrice += totalPrice;
      }
    });

    const selection: Omit<WizardHotelSelection, "id"> = {
      hotel,
      roomSelections: wizardRoomSelections,
      checkInDate,
      checkOutDate,
      nights,
      totalStayPrice,
    };

    onValidateSelection?.(selection);
  }, [
    roomSlots,
    roomSelections,
    passengers,
    nights,
    hotel,
    checkInDate,
    checkOutDate,
    onValidateSelection,
  ]);

  const currentSlotData = !isRecapStep
    ? filteredRoomsPerSlot[currentStepIndex]
    : null;

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
            <Building2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="font-semibold text-emerald-800">{hotel.title}</h2>
            <p className="text-sm text-emerald-600">
              {nights > 0 ? `${nights} nuit${nights > 1 ? "s" : ""} - ` : ""}
              {hotel.rooms.length} type
              {hotel.rooms.length > 1 ? "s" : ""} de chambre disponible
              {hotel.rooms.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      <StepIndicator
        currentStep={currentStepIndex}
        totalSteps={totalSteps}
        isRecap={isRecapStep}
      />

      {isRecapStep ? (
        <RoomSelectionSummary
          roomSlots={roomSlots}
          roomSelections={roomSelections}
          passengers={passengers}
          nights={nights}
          onModify={handleModifyFromRecap}
          onValidate={handleValidate}
        />
      ) : (
        currentSlotData && (
          <SlotSection
            slotData={currentSlotData}
            assignedPassengers={getAssignedPassengers(
              currentSlotData.slot,
              passengers
            )}
            nights={nights}
            onRoomSelected={(room) =>
              handleRoomSelect(currentSlotData.slot.id, room)
            }
            selectedRoomId={roomSelections.get(currentSlotData.slot.id)?.id}
          />
        )
      )}

      {currentStepIndex > 0 && (
        <div className="flex justify-start">
          <Button
            onClick={handlePrevious}
            className="flex items-center gap-2 px-4 py-2 rounded-lg"
          >
            <ChevronLeft className="w-5 h-5" />
            Precedent
          </Button>
        </div>
      )}
    </div>
  );
};

export default FilteredRoomsDisplay;
