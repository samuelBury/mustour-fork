import React, { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Bed,
  DollarSign,
  CheckSquare,
  Square,
  Hotel,
} from "lucide-react";
import SVG from "react-inlinesvg";

import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { Room, RoomType } from "@/types/hostingPricing";
import Image from "@/components/Image/Image";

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
            <div key={room.roomTypeId} className="bg-[#ede4d0] rounded-lg">
              <BlockTitle
                key={room.roomTypeId}
                title={room.name}
                icon={<Bed className="w-5 h-5 text-white" />}
                color="#1B4965"
                defaultFolded={false}
                forceCanBeFolded={false}
                rightElementOutside={
                  <div className="flex items-center w-full justify-end gap-4 text-sm mr-4">
                    {room.adults && (
                      <LabelBlock
                        label="Adultes"
                        icon={<SVG src="/svgs/icons/adult.svg" />}
                        className={{
                          container:
                            "bg-primary-1100 after:bg-primary-1100 border-blue-100",
                          label:
                            "bg-primary-1100 after:bg-primary-1100 text-lg gap-4",
                        }}
                      >
                        <span className="text-black-500 text-lg text-center font-bold w-16 ">
                          {room.adults}
                        </span>
                      </LabelBlock>
                    )}
                    {room.children && room.children > 0 && (
                      <LabelBlock
                        label="Enfants"
                        icon={<SVG src="/svgs/icons/child.svg" />}
                        className={{
                          container:
                            "bg-primary-1100 after:bg-primary-1100 border-blue-100",
                          label:
                            "bg-primary-1100 after:bg-primary-1100 text-lg gap-4",
                        }}
                      >
                        <span className="text-black-500 text-lg text-center font-bold w-16">
                          {room.children}
                        </span>
                      </LabelBlock>
                    )}
                  </div>
                }
                classNames={{
                  container: isSelected
                    ? "border-l-4 border-blue-500 pb-0"
                    : "pb-0",
                  titleContainer: "text-white",
                  rightElementOutside: "w-full",
                }}
              >
                <div className="flex gap-6">
                  {/* Image et checkbox */}
                  <div className="relative flex-shrink-0">
                    <div className="w-48 h-32 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                      {room.photo ? (
                        <Image
                          src={room.photo}
                          alt={room.name}
                          width={192}
                          height={128}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Hotel className="w-16 h-16 text-gray-400" />
                      )}
                    </div>

                    {/* Checkbox en haut à droite */}
                    <Button
                      variant="transparent"
                      onClick={() => onRoomSelectionChange(room.roomTypeId)}
                      className="absolute -top-2 -right-2 p-1 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-6 h-6 text-blue-600" />
                      ) : (
                        <Square className="w-6 h-6 text-gray-400" />
                      )}
                    </Button>
                  </div>

                  {/* Contenu principal */}
                  <div className="flex-1 flex items-center justify-between">
                    <div className="flex flex-col text-lg font-bold gap-2">
                      <span>Total des chambres: {room.totalRooms}</span>
                      <span className="text-red-500">
                        Chambres restantes: {maxQuantity}
                      </span>
                    </div>

                    <div className="flex items-center gap-6">
                      {/* Champ allocation */}
                      <LabelBlock
                        label="Allotement"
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

                      {/* Icône tarification */}
                      <div className="flex flex-col items-center gap-2">
                        <Button
                          onClick={() => onPricingClick(room.roomTypeId)}
                          variant="transparent"
                          title="Définir tarifs"
                        >
                          <Image
                            src="/images/icones/money.png"
                            alt="Tarification"
                            width={32}
                            height={32}
                            className="w-8 h-8"
                          />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </BlockTitle>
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
