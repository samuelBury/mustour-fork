import React, { useState } from "react";
import { Trash2, Calendar, DollarSign } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import RoomSelector from "./RoomSelector";
import AllotmentRoomsCard from "./AllotmentRoomsCard";
import AllotmentPricingModal from "@/components/Pricing/AllotmentPricingModal";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { AllotmentPriceDate as AllotmentPriceDateType } from "@/types/hostingPricing";
import { format } from "date-fns";

interface AllotmentPriceDateProps {
  priceDate: AllotmentPriceDateType;
  priceDateIndex: number;
  subPeriodIndex: number;
  allotmentIndex: number;
  subPeriodStartDate: Date;
  subPeriodEndDate: Date;
}

const AllotmentPriceDate: React.FC<AllotmentPriceDateProps> = ({
  priceDate,
  priceDateIndex,
  subPeriodIndex,
  allotmentIndex,
  subPeriodStartDate,
  subPeriodEndDate,
}) => {
  const {
    availableRooms,
    getFieldError,
    handleUpdatePriceDate,
    handleRemovePriceDate,
    handleUpdatePriceDateRoomSelection,
    handleUpdatePriceDateRoom,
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

  const handleRoomSelectionChange = (roomId: string) => {
    setSelectedRoomsForBulkPricing((prev) =>
      prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : [...prev, roomId]
    );
  };

  const handleSelectAll = () => {
    const allRoomIds = priceDate.rooms.map((r) => r.roomTypeId);
    const isAllSelected = allRoomIds.every((id) =>
      selectedRoomsForBulkPricing.includes(id)
    );
    setSelectedRoomsForBulkPricing(isAllSelected ? [] : allRoomIds);
  };

  const handlePricingClick = (roomId: string) => {
    setSelectedRoomForPricing(roomId);
    setPricingMode("single");
    setShowPricingModal(true);
  };

  const handleBulkPricingClick = () => {
    setPricingMode("bulk");
    setShowPricingModal(true);
  };

  const handleUpdateRoom = (
    roomIndex: number,
    field: "quantity" | "price",
    value: number
  ) => {
    handleUpdatePriceDateRoom(
      allotmentIndex,
      subPeriodIndex,
      priceDateIndex,
      roomIndex,
      field,
      value
    );
  };

  return (
    <BlockTitle
      title={`Transaction du ${format(priceDate.date, "dd/MM/yyyy")}`}
      icon={<Calendar className="w-5 h-5" />}
      classNames={{
        title: "text-base font-medium",
      }}
      rightElementOutside={
        <Button
          variant="transparent"
          size="sm"
          onClick={() =>
            handleRemovePriceDate(
              allotmentIndex,
              subPeriodIndex,
              priceDateIndex
            )
          }
          className="text-red-600 hover:text-red-700"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      }
    >
      <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabelBlock
            label="Date de transaction"
            error={getFieldError?.(
              `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.priceDates.${priceDateIndex}.date`
            )}
          >
            <Input
              type="date"
              value={format(priceDate.date, "yyyy-MM-dd")}
              onChange={(e) =>
                handleUpdatePriceDate(
                  allotmentIndex,
                  subPeriodIndex,
                  priceDateIndex,
                  "date",
                  new Date(e.target.value)
                )
              }
            />
          </LabelBlock>

          <RoomSelector
            availableRooms={availableRooms}
            selectedRoomIds={priceDate.selectedRoomIds}
            onSelectionChange={(selectedRoomIds) =>
              handleUpdatePriceDateRoomSelection(
                allotmentIndex,
                subPeriodIndex,
                priceDateIndex,
                selectedRoomIds
              )
            }
          />
        </div>

        <div className="text-sm text-gray-600">
          <DollarSign className="w-4 h-4 inline mr-1" />
          Allotement pour la période: {format(
            subPeriodStartDate,
            "dd/MM/yyyy"
          )}{" "}
          - {format(subPeriodEndDate, "dd/MM/yyyy")}
        </div>

        {priceDate.rooms.length > 0 && (
          <AllotmentRoomsCard
            rooms={priceDate.rooms}
            availableRooms={availableRooms}
            subPeriodStartDate={subPeriodStartDate}
            subPeriodEndDate={subPeriodEndDate}
            getAvailableRoomCount={getAvailableRoomCount}
            allotmentIndex={allotmentIndex}
            subPeriodIndex={subPeriodIndex}
            selectedRoomIds={selectedRoomsForBulkPricing}
            onRoomSelectionChange={handleRoomSelectionChange}
            onSelectAll={handleSelectAll}
            onPricingClick={handlePricingClick}
            onBulkPricingClick={handleBulkPricingClick}
            onUpdateRoom={handleUpdateRoom}
          />
        )}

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
            priceDateIndex={priceDateIndex}
            rooms={priceDate.rooms}
            subPeriodStartDate={subPeriodStartDate}
            subPeriodEndDate={subPeriodEndDate}
            availableRooms={availableRooms}
          />
        )}
      </div>
    </BlockTitle>
  );
};

export default AllotmentPriceDate;
