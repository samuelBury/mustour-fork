import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import RoomSelector from "./RoomSelector";
import AllotmentRoomsCard from "./AllotmentRoomsCard";
import AllotmentPricingModal from "@/components/Pricing/AllotmentPricingModal";
import { format } from "date-fns";
import { useAllotmentContext } from "@/contexts/AllotmentContext";

interface AllotmentSubPeriodProps {
  subPeriod: {
    startDate: Date;
    endDate: Date;
    selectedRoomIds: string[];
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
  };
  subPeriodIndex: number;
  allotmentIndex: number;
}

const AllotmentSubPeriod: React.FC<AllotmentSubPeriodProps> = ({
  subPeriod,
  subPeriodIndex,
  allotmentIndex,
}) => {
  const {
    availableRooms,
    periodStartDate,
    periodEndDate,
    getFieldError,
    handleUpdateSubPeriod,
    handleUpdateRoom,
    handleRemoveSubPeriod,
    handleUpdateSubPeriodRoomSelection,
    getAvailableRoomCount,
  } = useAllotmentContext();

  const [showPricingModal, setShowPricingModal] = useState(false);
  const [pricingMode, setPricingMode] = useState<"single" | "bulk" | null>(
    null
  );
  const [selectedRoomForPricing, setSelectedRoomForPricing] = useState<
    string | null
  >(null);
  const [selectedRoomsForBulkPricing, setSelectedRoomsForBulkPricing] =
    useState<string[]>([]);

  return (
    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
      <div className="flex justify-between items-center">
        <div className="flex gap-4 flex-1">
          <LabelBlock
            label="Date début"
            error={getFieldError?.(
              `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.startDate`
            )}
          >
            <Input
              type="date"
              value={format(subPeriod.startDate, "yyyy-MM-dd")}
              min={
                periodStartDate
                  ? format(periodStartDate, "yyyy-MM-dd")
                  : undefined
              }
              max={
                periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : undefined
              }
              onChange={(e) =>
                handleUpdateSubPeriod(
                  allotmentIndex,
                  subPeriodIndex,
                  "startDate",
                  e.target.value
                )
              }
            />
          </LabelBlock>
          <LabelBlock
            label="Date fin"
            error={getFieldError?.(
              `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.endDate`
            )}
          >
            <Input
              type="date"
              value={format(subPeriod.endDate, "yyyy-MM-dd")}
              min={
                periodStartDate
                  ? format(periodStartDate, "yyyy-MM-dd")
                  : undefined
              }
              max={
                periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : undefined
              }
              onChange={(e) =>
                handleUpdateSubPeriod(
                  allotmentIndex,
                  subPeriodIndex,
                  "endDate",
                  e.target.value
                )
              }
            />
          </LabelBlock>
          <div className="w-80">
            <RoomSelector
              availableRooms={availableRooms}
              selectedRoomIds={subPeriod.selectedRoomIds}
              onSelectionChange={(selectedRoomIds) =>
                handleUpdateSubPeriodRoomSelection(
                  allotmentIndex,
                  subPeriodIndex,
                  selectedRoomIds
                )
              }
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="transparent"
            size="sm"
            onClick={() =>
              handleRemoveSubPeriod(allotmentIndex, subPeriodIndex)
            }
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <AllotmentRoomsCard
        rooms={subPeriod.rooms}
        availableRooms={availableRooms}
        subPeriodStartDate={subPeriod.startDate}
        subPeriodEndDate={subPeriod.endDate}
        getAvailableRoomCount={getAvailableRoomCount}
        allotmentIndex={allotmentIndex}
        subPeriodIndex={subPeriodIndex}
        selectedRoomIds={selectedRoomsForBulkPricing}
        onRoomSelectionChange={(roomId) => {
          setSelectedRoomsForBulkPricing((prev) =>
            prev.includes(roomId)
              ? prev.filter((id) => id !== roomId)
              : [...prev, roomId]
          );
        }}
        onSelectAll={() => {
          const allRoomIds = subPeriod.rooms.map((r) => r.roomTypeId);
          const isAllSelected = allRoomIds.every((id) =>
            selectedRoomsForBulkPricing.includes(id)
          );
          setSelectedRoomsForBulkPricing(isAllSelected ? [] : allRoomIds);
        }}
        onPricingClick={(roomId) => {
          setSelectedRoomForPricing(roomId);
          setPricingMode("single");
          setShowPricingModal(true);
        }}
        onBulkPricingClick={() => {
          setPricingMode("bulk");
          setShowPricingModal(true);
        }}
        onUpdateRoom={(roomIndex, field, value) =>
          handleUpdateRoom(
            allotmentIndex,
            subPeriodIndex,
            roomIndex,
            field,
            value
          )
        }
      />

      {showPricingModal && pricingMode && (
        <AllotmentPricingModal
          isOpen={showPricingModal}
          onClose={() => {
            setShowPricingModal(false);
            setPricingMode(null);
            setSelectedRoomForPricing(null);
          }}
          mode={{
            type: pricingMode,
            roomIds:
              pricingMode === "single" && selectedRoomForPricing
                ? [selectedRoomForPricing]
                : selectedRoomsForBulkPricing,
          }}
          allotmentIndex={allotmentIndex}
          subPeriodIndex={subPeriodIndex}
          subPeriod={subPeriod}
          availableRooms={availableRooms}
        />
      )}
    </div>
  );
};

export default AllotmentSubPeriod;
