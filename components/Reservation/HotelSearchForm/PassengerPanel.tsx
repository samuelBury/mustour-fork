"use client";

import {
  PassengerInfo,
  getPassengerDisplayLabel,
  getPassengerId,
} from "./types";
import { twMerge } from "tailwind-merge";
import { User, Check } from "lucide-react";
import Button from "@/components/Button";

interface PassengerPanelProps {
  passengers: PassengerInfo[];
  selectedPassengerIds: string[];
  onTogglePassenger: (passengerId: string) => void;
  isPassengerAssigned: (passengerId: string) => boolean;
  isPassengerSelected: (passengerId: string) => boolean;
  getPassengerRoomIndex: (passengerId: string) => number | null;
}

const PassengerPanel = ({
  passengers,
  selectedPassengerIds,
  onTogglePassenger,
  isPassengerAssigned,
  isPassengerSelected,
  getPassengerRoomIndex,
}: PassengerPanelProps) => {
  const handlePassengerClick = (passengerId: string) => {
    onTogglePassenger(passengerId);
  };

  return (
    <div className="border rounded-lg p-4 bg-white min-w-[200px]" data-testid="passenger-panel">
      <h4 className="font-semibold text-gray-800 mb-3 text-center border-b pb-2">
        Liste des passagers
      </h4>

      {passengers.length === 0 ? (
        <p className="text-gray-400 text-sm text-center italic" data-testid="no-passengers">
          Aucun passager
        </p>
      ) : (
        <div className="space-y-2">
          {passengers.map((passenger) => {
            const passengerId = getPassengerId(passenger);
            const isSelected = isPassengerSelected(passengerId);
            const isAssigned = isPassengerAssigned(passengerId);
            const roomIndex = getPassengerRoomIndex(passengerId);

            return (
              <Button
                key={passengerId}
                variant="transparent"
                onClick={() => handlePassengerClick(passengerId)}
                className={twMerge(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all text-sm",
                  isSelected
                    ? "bg-emerald-100 border-2 border-emerald-500"
                    : isAssigned
                    ? "bg-gray-100 border border-gray-300 text-gray-500"
                    : "bg-white border border-gray-200 hover:bg-gray-50"
                )}
                data-testid={`passenger-${passengerId}`}
              >
                <User className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 truncate">
                  {getPassengerDisplayLabel(passenger)}
                </span>
                {isAssigned && roomIndex !== null && (
                  <span className="flex items-center gap-1 text-xs text-emerald-600">
                    <Check className="w-3 h-3" />
                    Ch.{roomIndex + 1}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      )}

      {selectedPassengerIds.length > 0 && (
        <p className="text-xs text-emerald-600 mt-3 text-center">
          {selectedPassengerIds.length} passager{selectedPassengerIds.length > 1 ? 's' : ''} sélectionné{selectedPassengerIds.length > 1 ? 's' : ''}
          <br />
          Cliquez sur une chambre pour assigner
        </p>
      )}
    </div>
  );
};

export default PassengerPanel;
