import React, { useState } from "react";
import AllotmentRoomsCard from "./AllotmentRoomsCard";
import AllotmentPricingModal from "@/components/Pricing/AllotmentPricingModal";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { Room } from "@/types/hostingPricing";

interface AllotmentSubPeriodProps {
  subPeriod: {
    startDate: Date;
    endDate: Date;
    selectedRoomIds: string[];
    rooms: Room[];
  };
  subPeriodIndex: number;
  allotmentIndex: number;
}

const AllotmentSubPeriod: React.FC<AllotmentSubPeriodProps> = ({
  subPeriod,
  subPeriodIndex,
  allotmentIndex,
}) => {
  const { availableRooms, handleUpdateRoom, getAvailableRoomCount } =
    useAllotmentContext();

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
    <div className="bg-gray-50 rounded-lg p-4">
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
