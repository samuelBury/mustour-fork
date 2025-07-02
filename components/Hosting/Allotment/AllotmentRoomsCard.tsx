import React, { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Bed,
  Users,
  DollarSign,
  CheckSquare,
  Square,
} from "lucide-react";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";
import { useAllotmentContext } from "@/contexts/AllotmentContext";

interface AllotmentRoomsCardProps {
  rooms: Array<{
    roomTypeId: string;
    quantity: number;
    price: number;
    basePrice?: number;
    minimumPrice?: number;
    ageTypePrices?: Array<{
      ageTypeId: string;
      price: number;
      position: number;
    }>;
    isPricingDefined?: boolean;
  }>;
  availableRooms: Array<{
    id: string;
    name: string;
    totalRooms: number;
  }>;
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

  const allRoomIds = rooms.map((r) => r.roomTypeId);
  const isAllSelected =
    allRoomIds.length > 0 &&
    allRoomIds.every((id) => selectedRoomIds.includes(id));
  const selectedCount = selectedRoomIds.filter((id) =>
    allRoomIds.includes(id)
  ).length;

  if (rooms.length === 0) {
    return (
      <div className="text-sm text-gray-500 italic">
        Aucune chambre sélectionnée
      </div>
    );
  }

  const visibleRooms = isExpanded ? rooms : rooms.slice(0, 1);
  const remainingCount = rooms.length - 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
          {rooms.length > 1 && (
            <Button
              variant="transparent"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 hover:text-gray-800 transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
          )}
          <span>
            Chambres allouées
            {rooms.length > 1 && (
              <span className="ml-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                {rooms.length}
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {rooms.length > 0 && (
            <Button
              type="button"
              variant="transparent"
              onClick={onSelectAll}
              className="flex items-center gap-2 text-sm hover:bg-gray-100 px-2 py-1 rounded"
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
      </div>

      <div className="space-y-3">
        {visibleRooms.map((room) => {
          const roomInfo = availableRooms.find((r) => r.id === room.roomTypeId);
          // Find the actual index of this room in the full rooms array
          const actualRoomIndex = rooms.findIndex(
            (r) => r.roomTypeId === room.roomTypeId
          );
          const errorPath = `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.rooms.${actualRoomIndex}.quantity`;

          const maxQuantity = getAvailableRoomCount(
            { id: roomInfo?.id, totalRooms: roomInfo?.totalRooms },
            subPeriodStartDate,
            subPeriodEndDate
          );

          const isSelected = selectedRoomIds.includes(room.roomTypeId);

          return (
            <div
              key={room.roomTypeId}
              className={`flex items-center justify-between rounded-xl border p-5 shadow-sm hover:shadow-md transition-all ${
                isSelected ? "border-blue-400 bg-blue-50/50" : "border-gray-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <Button
                  variant="transparent"
                  onClick={() => onRoomSelectionChange(room.roomTypeId)}
                  className="p-1 hover:bg-gray-200 rounded transition-colors"
                >
                  {isSelected ? (
                    <CheckSquare className="w-5 h-5 text-blue-600" />
                  ) : (
                    <Square className="w-5 h-5 text-gray-400" />
                  )}
                </Button>

                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Bed className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h6 className="font-semibold text-gray-900 text-base">
                    {roomInfo?.name}
                  </h6>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {maxQuantity} chambres disponibles
                  </p>
                  {room.isPricingDefined && room.basePrice !== undefined && (
                    <p className="text-xs text-green-600 font-medium mt-1">
                      Prix défini: {room.basePrice}€
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <LabelBlock
                  label="Allocation"
                  error={getFieldError?.(errorPath)}
                >
                  <Input
                    type="number"
                    min="0"
                    max={maxQuantity}
                    value={room.quantity}
                    onChange={(e) =>
                      onUpdateRoom(
                        actualRoomIndex,
                        "quantity",
                        parseInt(e.target.value) || 0
                      )
                    }
                    className="w-32 text-center text-lg font-semibold"
                    placeholder="0"
                  />
                </LabelBlock>

                <div className="flex flex-col items-center gap-2">
                  <Button
                    type="button"
                    variant={room.isPricingDefined ? "outline" : "primary"}
                    size="sm"
                    onClick={() => onPricingClick(room.roomTypeId)}
                    className={`flex items-center gap-2 ${
                      room.isPricingDefined
                        ? "border-green-500 text-green-700 hover:bg-green-50"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    {room.isPricingDefined
                      ? "Modifier tarifs"
                      : "Définir tarifs"}
                  </Button>

                  <div className="text-center">
                    <div className="text-xs text-gray-500">Restante</div>
                    <div className="bg-green-50 text-green-700 px-3 py-1 rounded text-sm font-medium">
                      {maxQuantity}
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
