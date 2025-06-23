import React, { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/Button";

interface RoomSelectorProps {
  availableRooms: Array<{
    id: string;
    name: string;
    maxQuantity: number;
  }>;
  selectedRoomIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
}

const RoomSelector: React.FC<RoomSelectorProps> = ({
  availableRooms,
  selectedRoomIds,
  onSelectionChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleRoom = (roomId: string) => {
    if (selectedRoomIds.includes(roomId)) {
      onSelectionChange(selectedRoomIds.filter((id) => id !== roomId));
    } else {
      onSelectionChange([...selectedRoomIds, roomId]);
    }
  };

  const selectAll = () => {
    const allRoomIds = availableRooms.map((room) => room.id);
    onSelectionChange(allRoomIds);
  };

  const deselectAll = () => {
    onSelectionChange([]);
  };

  const isAllSelected = selectedRoomIds.length === availableRooms.length;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Types de chambres à inclure
      </label>

      <div className="relative">
        <Button
          type="button"
          variant="transparent"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-md bg-white text-left",
            "hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          )}
        >
          <span className="text-gray-700">
            {selectedRoomIds.length === 0
              ? "Sélectionner des types de chambres"
              : `${selectedRoomIds.length} type(s) sélectionné(s)`}
          </span>
          <ChevronDown
            className={cn(
              "w-4 h-4 text-gray-400 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </Button>

        {isOpen && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
            {/* Option pour sélectionner/désélectionner tout */}
            <div className="border-b border-gray-200">
              <div
                className="flex items-center px-3 py-2 hover:bg-blue-50 cursor-pointer bg-gray-50"
                onClick={isAllSelected ? deselectAll : selectAll}
              >
                <div
                  className={cn(
                    "w-4 h-4 mr-3 border border-gray-300 rounded flex items-center justify-center",
                    isAllSelected && "bg-blue-500 border-blue-500"
                  )}
                >
                  {isAllSelected && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className="text-sm font-medium text-gray-800">
                  {isAllSelected ? "Désélectionner tout" : "Sélectionner tout"}
                </span>
              </div>
            </div>

            {/* Liste des chambres individuelles */}
            {availableRooms.map((room) => (
              <div
                key={room.id}
                className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                onClick={() => toggleRoom(room.id)}
              >
                <div
                  className={cn(
                    "w-4 h-4 mr-3 border border-gray-300 rounded flex items-center justify-center",
                    selectedRoomIds.includes(room.id) &&
                      "bg-blue-500 border-blue-500"
                  )}
                >
                  {selectedRoomIds.includes(room.id) && (
                    <Check className="w-3 h-3 text-white" />
                  )}
                </div>
                <span className="text-sm text-gray-700">{room.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomSelector;
