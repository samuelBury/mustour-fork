"use client";

import Button from "@/components/Button";
import OptionsIcon from "@/components/Hosting/OptionsIcon";
import {
  RoomSlot,
  PassengerInfo,
  getPassengerDisplayLabel,
  getPassengerId,
} from "./types";
import { roomTypeOptions } from "@/components/Hosting/RoomDetails/RoomDetailsService";
import { twMerge } from "tailwind-merge";
import { X } from "lucide-react";

interface RoomSlotCardProps {
  room: RoomSlot;
  passengers: PassengerInfo[];
  isHighlighted?: boolean;
  onAddClick: () => void;
  onRemovePassenger: (passengerId: string) => void;
}

const RoomSlotCard = ({
  room,
  passengers,
  isHighlighted = false,
  onAddClick,
  onRemovePassenger,
}: RoomSlotCardProps) => {
  // Get the assigned passengers for this room
  const assignedPassengers = passengers.filter((p) =>
    room.assignedPassengerIds.includes(getPassengerId(p))
  );

  // Get display labels for room type and view
  const roomTypeLabel =
    roomTypeOptions.roomTypes.find((opt) => opt.value === room.filter.roomType)
      ?.label || "-";
  const viewLabel =
    roomTypeOptions.viewOptions.find((opt) => opt.value === room.filter.view)
      ?.label || "-";

  return (
    <div
      className={twMerge(
        "border rounded-lg p-4 bg-white min-w-[200px]",
        isHighlighted
          ? "border-emerald-500 ring-2 ring-emerald-200"
          : "border-gray-300"
      )}
      data-testid={`room-card-${room.index}`}
    >
      {/* Header */}
      <h4 className="font-semibold text-gray-800 mb-3 text-center border-b pb-2">
        Chambre {room.index + 1}
      </h4>

      {/* Room Type and View */}
      <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
        <div className="text-center">
          <span className="text-gray-500 block">Type</span>
          <span className="font-medium">{roomTypeLabel}</span>
        </div>
        <div className="text-center">
          <span className="text-gray-500 block">Vue</span>
          <span className="font-medium">{viewLabel}</span>
        </div>
      </div>

      {/* Amenity Icons */}
      {room.filter.options.length > 0 && (
        <div className="flex flex-wrap gap-1 justify-center mb-3 py-2 border-t border-b border-gray-100">
          {room.filter.options.map((option) => (
            <span key={option} className="text-gray-500">
              <OptionsIcon value={option} />
            </span>
          ))}
        </div>
      )}

      {/* Assigned Passengers */}
      <div className="mb-3 min-h-[60px]">
        {assignedPassengers.length > 0 ? (
          <div className="space-y-1">
            {assignedPassengers.map((passenger) => {
              const passengerId = getPassengerId(passenger);

              return (
                <div
                  key={passengerId}
                  className="flex items-center justify-between bg-gray-50 rounded px-2 py-1 text-sm"
                >
                  <span className="truncate">
                    {getPassengerDisplayLabel(passenger)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemovePassenger(passengerId)}
                    className="text-red-500 hover:text-red-700 ml-2"
                    aria-label="Retirer le passager"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-400 text-sm text-center italic">
            Aucun passager
          </p>
        )}
      </div>

      {/* Add Button */}
      <Button
        onClick={onAddClick}
        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg"
        data-testid={`room-add-button-${room.index}`}
      >
        Ajouter
      </Button>
    </div>
  );
};

export default RoomSlotCard;
