import React, { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  DollarSign,
  CheckSquare,
  Square,
} from "lucide-react";

import Button from "@/components/Button";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { Room, RoomType } from "@/types/hostingPricing";
import RoomCard from "@/components/RoomCard/RoomCard";

interface AllotmentRoomsCardProps {
  rooms: Room[];
  availableRooms: RoomType[];
  subPeriodStartDate: Date;
  subPeriodEndDate: Date;
  getAvailableRoomCount: (
    room: { id: string; totalRooms: number },
    startDate?: Date | null,
    endDate?: Date | null
  ) => number;
  onUpdateRoom: (
    roomIndex: number,
    field: "quantity" | "price",
    value: number
  ) => void;
  allotmentIndex: number;
  subPeriodIndex: number;
  selectedRoomIds: string[];
  onRoomSelectionChange: (roomId: string) => void;
  onSelectAll: () => void;
  onPricingClick: (roomId: string) => void;
  onBulkPricingClick: () => void;
}

const AllotmentRoomsCard: React.FC<AllotmentRoomsCardProps> = ({
  rooms,
  availableRooms,
  subPeriodStartDate,
  subPeriodEndDate,
  getAvailableRoomCount,
  onUpdateRoom,
  allotmentIndex,
  subPeriodIndex,
  selectedRoomIds,
  onRoomSelectionChange,
  onSelectAll,
  onPricingClick,
  onBulkPricingClick,
}) => {
  const { getFieldError } = useAllotmentContext();
  const [isExpanded, setIsExpanded] = useState(false);

  // Merge availableRooms avec rooms pour avoir des données complètes
  const mergedRooms = rooms.map((room) => {
    const availableRoom = availableRooms.find(
      (ar) => ar.id === room.roomTypeId
    );
    return {
      ...room,
      name: availableRoom?.name || "Chambre inconnue",
      totalRooms: availableRoom?.totalRooms || 0,
      type: availableRoom?.type,
      capacity: availableRoom?.capacity,
      maxOccupancy: availableRoom?.maxOccupancy,
      // Garder les données de room qui peuvent override availableRoom
      adults: room.adults || availableRoom?.adults,
      children: room.children || availableRoom?.children,
      infants: room.infants || availableRoom?.infants,
      photo: room.photo || availableRoom?.photo,
    };
  });

  const allRoomIds = mergedRooms.map((r) => r.roomTypeId);
  const isAllSelected =
    allRoomIds.length > 0 &&
    allRoomIds.every((id) => selectedRoomIds.includes(id));
  const selectedCount = selectedRoomIds.filter((id) =>
    allRoomIds.includes(id)
  ).length;

  if (mergedRooms.length === 0) {
    return (
      <div className="text-sm text-gray-500 italic">
        Aucune chambre sélectionnée
      </div>
    );
  }

  const visibleRooms = isExpanded ? mergedRooms : mergedRooms.slice(0, 1);
  const remainingCount = mergedRooms.length - 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {rooms.length > 0 && (
            <Button
              type="button"
              variant="transparent"
              onClick={onSelectAll}
              className="flex items-center gap-2 text-sm hover:bg-gray-100 px-3 py-2 rounded"
            >
              {isAllSelected ? (
                <CheckSquare className="w-4 h-4 text-blue-600" />
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              Tout sélectionner
            </Button>
          )}

          {selectedCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onBulkPricingClick}
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
            >
              <DollarSign className="w-4 h-4" />
              Tarification groupée ({selectedCount})
            </Button>
          )}
        </div>

        {rooms.length > 1 && (
          <Button
            variant="transparent"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 hover:text-gray-800 transition-colors text-sm"
          >
            {isExpanded ? (
              <>
                <ChevronDown className="w-4 h-4" />
                Réduire
              </>
            ) : (
              <>
                <ChevronRight className="w-4 h-4" />
                Voir toutes les chambres ({rooms.length})
              </>
            )}
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {visibleRooms.map((room) => {
          const actualRoomIndex = rooms.findIndex(
            (r) => r.roomTypeId === room.roomTypeId
          );
          const errorPath = `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.rooms.${actualRoomIndex}.quantity`;

          const maxQuantity = getAvailableRoomCount(
            { id: room.roomTypeId, totalRooms: room.totalRooms },
            subPeriodStartDate,
            subPeriodEndDate
          );

          const isSelected = selectedRoomIds.includes(room.roomTypeId);

          return (
            <RoomCard
              key={room.roomTypeId}
              room={{
                roomTypeId: room.roomTypeId,
                name: room.name,
                totalRooms: room.totalRooms,
                adults: room.adults,
                children: room.children,
                infants: room.infants,
                photo: room.photo,
                quantity: room.quantity,
              }}
              maxQuantity={maxQuantity}
              onQuantityChange={(quantity) =>
                onUpdateRoom(actualRoomIndex, "quantity", quantity)
              }
              onSelectionChange={onRoomSelectionChange}
              onPricingClick={onPricingClick}
              isSelected={isSelected}
              error={getFieldError?.(errorPath)}
            />
          );
        })}

        {!isExpanded && remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="w-full py-3 text-sm text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors border border-blue-200 hover:border-blue-300"
          >
            Voir {remainingCount} chambre{remainingCount > 1 ? "s" : ""} de plus
          </button>
        )}
      </div>
    </div>
  );
};

export default AllotmentRoomsCard;
