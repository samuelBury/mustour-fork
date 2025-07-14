import React, { useState, useMemo } from "react";
import { Check, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/Button";
import { Modal } from "@/components/ui/Modal";
import RoomCard from "@/components/RoomCard/RoomCard";
import { SearchCheck } from "lucide-react";

interface RoomSelectorProps {
  availableRooms: Array<{
    id: string;
    name: string;
    type?: string;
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
  const [selectedRoomTypes, setSelectedRoomTypes] = useState<string[]>([]);

  // Extraire tous les types uniques de chambres
  const roomTypes = useMemo(() => {
    const types = availableRooms
      .map((room) => room.type)
      .filter((type): type is string => Boolean(type))
      .filter((type, index, arr) => arr.indexOf(type) === index)
      .sort();
    return types;
  }, [availableRooms]);

  // Filtrer les chambres selon les types sélectionnés
  const filteredRooms = useMemo(() => {
    if (selectedRoomTypes.length === 0) {
      return availableRooms;
    }
    return availableRooms.filter(
      (room) => room.type && selectedRoomTypes.includes(room.type)
    );
  }, [availableRooms, selectedRoomTypes]);

  const toggleRoom = (roomId: string) => {
    if (selectedRoomIds.includes(roomId)) {
      onSelectionChange(selectedRoomIds.filter((id) => id !== roomId));
    } else {
      onSelectionChange([...selectedRoomIds, roomId]);
    }
  };

  const selectAll = () => {
    const allFilteredRoomIds = filteredRooms.map((room) => room.id);
    const otherSelectedRooms = selectedRoomIds.filter(
      (id) => !filteredRooms.some((room) => room.id === id)
    );
    onSelectionChange([...otherSelectedRooms, ...allFilteredRoomIds]);
  };

  const deselectAll = () => {
    const filteredRoomIds = filteredRooms.map((room) => room.id);
    const remainingSelectedRooms = selectedRoomIds.filter(
      (id) => !filteredRoomIds.includes(id)
    );
    onSelectionChange(remainingSelectedRooms);
  };

  const isAllFilteredSelected =
    filteredRooms.length > 0 &&
    filteredRooms.every((room) => selectedRoomIds.includes(room.id));

  const toggleRoomTypeFilter = (roomType: string) => {
    if (selectedRoomTypes.includes(roomType)) {
      setSelectedRoomTypes(
        selectedRoomTypes.filter((type) => type !== roomType)
      );
    } else {
      setSelectedRoomTypes([...selectedRoomTypes, roomType]);
    }
  };

  const clearTypeFilters = () => {
    setSelectedRoomTypes([]);
  };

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
          {/* Filtre par type de chambre */}
          {roomTypes.length > 0 && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <span className="font-medium text-gray-700">
                    Filtrer par type
                  </span>
                </div>
                {selectedRoomTypes.length > 0 && (
                  <Button
                    type="button"
                    variant="transparent"
                    size="sm"
                    onClick={clearTypeFilters}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Tout effacer
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {roomTypes.map((roomType) => (
                  <label
                    key={roomType}
                    className="flex items-center gap-2 cursor-pointer bg-white rounded-md border border-gray-200 px-3 py-2 hover:bg-gray-50"
                    onClick={() => toggleRoomTypeFilter(roomType)}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 border border-gray-300 rounded flex items-center justify-center",
                        selectedRoomTypes.includes(roomType) &&
                          "bg-blue-500 border-blue-500"
                      )}
                    >
                      {selectedRoomTypes.includes(roomType) && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </div>
                    <span className="text-sm text-gray-700">{roomType}</span>
                  </label>
                ))}
              </div>

              {selectedRoomTypes.length > 0 && (
                <div className="mt-2 text-sm text-gray-600">
                  {filteredRooms.length} chambre
                  {filteredRooms.length > 1 ? "s" : ""}
                  {selectedRoomTypes.length === 1 ? " de type" : " des types"} "
                  {selectedRoomTypes.join('", "')}"
                </div>
              )}
            </div>
          )}

          {/* Option pour sélectionner/désélectionner tout */}
          <div className="border-b border-gray-200 pb-4">
            <Button
              type="button"
              variant="transparent"
              onClick={isAllFilteredSelected ? deselectAll : selectAll}
              className="flex items-center px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-md w-full"
              disabled={filteredRooms.length === 0}
            >
              <div
                className={cn(
                  "w-4 h-4 mr-3 border border-gray-300 rounded flex items-center justify-center",
                  isAllFilteredSelected && "bg-blue-500 border-blue-500"
                )}
              >
                {isAllFilteredSelected && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </div>
              <span className="text-sm font-medium text-gray-800">
                {isAllFilteredSelected
                  ? "Désélectionner tout"
                  : "Sélectionner tout"}
                {selectedRoomTypes.length > 0 &&
                  ` (${filteredRooms.length} chambre${
                    filteredRooms.length > 1 ? "s" : ""
                  })`}
              </span>
            </Button>
          </div>

          {/* Liste des chambres avec RoomCard */}
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {filteredRooms.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {selectedRoomTypes.length > 0 ? (
                  <>
                    Aucune chambre trouvée pour le
                    {selectedRoomTypes.length > 1 ? "s" : ""} type
                    {selectedRoomTypes.length > 1 ? "s" : ""} "
                    {selectedRoomTypes.join('", "')}"
                  </>
                ) : (
                  "Aucune chambre disponible"
                )}
              </div>
            ) : (
              filteredRooms.map((room) => (
                <div key={room.id} className="relative">
                  <RoomCard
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
                      container:
                        "cursor-pointer hover:shadow-md transition-shadow",
                    }}
                  />
                  {room.type && (
                    <div className="absolute top-2 right-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-md">
                      {room.type}
                    </div>
                  )}
                </div>
              ))
            )}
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
