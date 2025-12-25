import { AlertCircle } from "lucide-react";
import { RoomWithPrices } from "@/types/reservation/hotelSearch";
import { PassengerInfo } from "../types";
import { RoomSlotWithFilteredRooms } from "../roomFilterUtils";
import { RoomCard } from "./RoomCard";
import { getRoomTypeLabel, getViewLabel, getEquipmentLabel } from "./utils";

interface SlotSectionProps {
  slotData: RoomSlotWithFilteredRooms;
  assignedPassengers: PassengerInfo[];
  nights: number;
  onRoomSelected?: (room: RoomWithPrices) => void;
  selectedRoomId?: string;
}

/**
 * Affiche les chambres pour un slot.
 */
export const SlotSection = ({
  slotData,
  assignedPassengers,
  nights,
  onRoomSelected,
  selectedRoomId,
}: SlotSectionProps) => {
  const { slot, filteredRooms } = slotData;
  const hasFilters =
    slot.filter.roomType || slot.filter.view || slot.filter.options.length > 0;

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg text-gray-800">
            Selectionnez une chambre
          </h3>
          {assignedPassengers.length > 0 && (
            <p className="text-sm text-gray-500">
              Pour: {assignedPassengers.map((p) => p.label).join(", ")}
            </p>
          )}
        </div>
        <span className="text-sm text-gray-500">
          {filteredRooms.length} chambre
          {filteredRooms.length > 1 ? "s" : ""} disponible
          {filteredRooms.length > 1 ? "s" : ""}
        </span>
      </div>

      {hasFilters && (
        <div className="flex flex-wrap gap-2 mb-4">
          {slot.filter.roomType && (
            <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-sm rounded">
              Type: {getRoomTypeLabel(slot.filter.roomType)}
            </span>
          )}
          {slot.filter.view && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded">
              Vue: {getViewLabel(slot.filter.view)}
            </span>
          )}
          {slot.filter.options.map((opt) => (
            <span
              key={opt}
              className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
            >
              {getEquipmentLabel(opt)}
            </span>
          ))}
        </div>
      )}

      {filteredRooms.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              assignedPassengers={assignedPassengers}
              nights={nights}
              onSelect={onRoomSelected ? () => onRoomSelected(room) : undefined}
              isSelected={room.id === selectedRoomId}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-gray-500">
          <AlertCircle className="w-10 h-10 mb-2" />
          <p>Aucune chambre ne correspond aux criteres</p>
          <p className="text-sm">Essayez de modifier les filtres</p>
        </div>
      )}
    </div>
  );
};
