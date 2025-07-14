import React, { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/Button";
import { Modal } from "@/components/ui/Modal";
import RoomCard from "@/components/RoomCard/RoomCard";
import { SearchCheck } from "lucide-react";

interface RoomSelectorProps {
  availableRooms: Array<{
    id: string;
    name: string;
    totalRooms: number;
    adults?: number;
    children?: number;
    infants?: number;
    photo?: string;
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
      <SearchCheck
        className="w-8 h-8 cursor-pointer"
        onClick={() => setIsOpen(true)}
      />

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Sélectionner les types de chambres"
        classNames={{
          content: "max-w-4xl",
        }}
      >
        <div className="space-y-4">
          {/* Option pour sélectionner/désélectionner tout */}
          <div className="border-b border-gray-200 pb-4">
            <Button
              type="button"
              variant="transparent"
              onClick={isAllSelected ? deselectAll : selectAll}
              className="flex items-center px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-md w-full"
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
            </Button>
          </div>

          {/* Liste des chambres avec RoomCard */}
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {availableRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={{
                  roomTypeId: room.id,
                  name: room.name,
                  adults: room.adults,
                  children: room.children,
                  infants: room.infants,
                  photo: room.photo,
                }}
                onSelectionChange={toggleRoom}
                isSelected={selectedRoomIds.includes(room.id)}
                classNames={{
                  container: "cursor-pointer hover:shadow-md transition-shadow",
                }}
              />
            ))}
          </div>

          {/* Actions du modal */}
          <div className="border-t border-gray-200 pt-4 flex justify-end">
            <Button
              type="button"
              onClick={() => setIsOpen(false)}
              variant="primary"
            >
              Valider la sélection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RoomSelector;
