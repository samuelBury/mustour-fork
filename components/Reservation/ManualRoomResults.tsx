"use client";

import { useState } from "react";
import { Building, Star, Check, ChevronDown, ChevronUp } from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import {
  ManualHotelSearchResult,
  ManualRoomAvailability,
  NightlyPriceBreakdown,
  AgeTypePriceDetail,
} from "@/types/reservation/hotelSearch";

// ============================================
// Types
// ============================================

interface PricePeriodBlock {
  startDate: string;
  endDate: string;
  pricePerNight: number;
  nightCount: number;
  sourceName?: string;
  sourceType: "period" | "subperiod";
}

interface ManualRoomResultsProps {
  results: ManualHotelSearchResult[];
  onSelect: (
    hotelId: string,
    hotelTitle: string,
    room: ManualRoomAvailability
  ) => void;
  selectedRoomId?: string;
}

// ============================================
// Helper Functions
// ============================================

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
  });
};

const groupNightsByPricePeriod = (
  nightlyBreakdown: NightlyPriceBreakdown[] | undefined,
  ageTypeId: string,
  position: number
): PricePeriodBlock[] => {
  if (!nightlyBreakdown || nightlyBreakdown.length === 0) {
    return [];
  }

  const blocks: PricePeriodBlock[] = [];
  let currentBlock: PricePeriodBlock | null = null;

  for (const night of nightlyBreakdown) {
    // Trouver le prix de cet occupant pour cette nuit
    let occupantPrice = 0;
    for (const roomDetail of night.roomDetails) {
      const occupant = roomDetail.occupants.find(
        (o) => o.ageTypeId === ageTypeId && o.position === position
      );
      if (occupant && occupant.price !== null) {
        occupantPrice = occupant.price;
        break;
      }
    }

    if (
      currentBlock &&
      currentBlock.pricePerNight === occupantPrice &&
      `${currentBlock.sourceType}-${currentBlock.sourceName || ""}` ===
        `${night.sourceType}-${night.sourceName || ""}`
    ) {
      // Continuer le bloc actuel
      currentBlock.endDate = night.date;
      currentBlock.nightCount += 1;
    } else {
      // Nouveau bloc
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      currentBlock = {
        startDate: night.date,
        endDate: night.date,
        pricePerNight: occupantPrice,
        nightCount: 1,
        sourceName: night.sourceName,
        sourceType: night.sourceType,
      };
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  return blocks;
};

const groupPassengersByAgeType = (
  pricesByAgeType: AgeTypePriceDetail[]
): Map<string, AgeTypePriceDetail[]> => {
  const grouped = new Map<string, AgeTypePriceDetail[]>();

  for (const price of pricesByAgeType) {
    const existing = grouped.get(price.ageTypeName) || [];
    existing.push(price);
    grouped.set(price.ageTypeName, existing);
  }

  // Trier par position dans chaque groupe
  for (const [key, passengers] of grouped) {
    passengers.sort((a, b) => a.position - b.position);
    grouped.set(key, passengers);
  }

  return grouped;
};

// ============================================
// Sub-Components
// ============================================

interface PriceDropdownProps {
  pricePerNight: number;
  periodBlocks: PricePeriodBlock[];
}

const PriceDropdown = ({ pricePerNight, periodBlocks }: PriceDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const hasMultiplePeriods = periodBlocks.length > 1;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => hasMultiplePeriods && setIsOpen(!isOpen)}
        className={`flex items-center gap-1 ${
          hasMultiplePeriods
            ? "cursor-pointer hover:text-blue-600"
            : "cursor-default"
        }`}
      >
        <span>{pricePerNight.toFixed(2)}EUR</span>
        {hasMultiplePeriods &&
          (isOpen ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          ))}
      </button>

      {isOpen && hasMultiplePeriods && (
        <div className="absolute z-10 left-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg p-2 min-w-[250px]">
          {periodBlocks.map((block, idx) => (
            <div
              key={idx}
              className={`text-sm py-1 px-2 ${
                block.sourceType === "subperiod"
                  ? "bg-amber-50 text-amber-800"
                  : "text-slate-600"
              }`}
            >
              <span className="font-medium">
                {formatDate(block.startDate)} - {formatDate(block.endDate)}
              </span>
              : {block.pricePerNight.toFixed(2)}EUR/nuit
              {block.sourceName && block.sourceType === "subperiod" && (
                <span className="ml-1 text-amber-600">
                  ({block.sourceName})
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface PassengerPriceRowProps {
  priceDetail: AgeTypePriceDetail;
  nightlyBreakdown: NightlyPriceBreakdown[] | undefined;
  totalNights: number;
}

const PassengerPriceRow = ({
  priceDetail,
  nightlyBreakdown,
  totalNights,
}: PassengerPriceRowProps) => {
  const periodBlocks = groupNightsByPricePeriod(
    nightlyBreakdown,
    priceDetail.ageTypeId,
    priceDetail.position
  );

  return (
    <tr className="border-b border-slate-100">
      <td className="py-2 px-4">
        <PriceDropdown
          pricePerNight={priceDetail.pricePerNight}
          periodBlocks={periodBlocks}
        />
      </td>
      <td className="py-2 px-4 text-center text-slate-600">{totalNights}</td>
      <td className="py-2 pl-4 text-right font-medium text-slate-800">
        {priceDetail.totalPrice.toFixed(2)}EUR
      </td>
    </tr>
  );
};

interface AgeTypeSectionProps {
  ageTypeName: string;
  passengers: AgeTypePriceDetail[];
  nightlyBreakdown: NightlyPriceBreakdown[] | undefined;
  totalNights: number;
}
const AgeTypeSection = ({
  ageTypeName,
  passengers,
  nightlyBreakdown,
  totalNights,
}: AgeTypeSectionProps) => {
  const totalForAgeType = passengers.reduce((sum, p) => sum + p.totalPrice, 0);

  return (
    <div className="mb-4 flex flex-col flex-1">
      {/* Header du type d'age */}
      <div className="bg-slate-100 px-3 py-2 rounded-t-md">
        <span className="font-semibold text-slate-700">
          {ageTypeName} x {passengers.length}
        </span>
      </div>

      {/* Tableau des prix */}
      <div className="overflow-x-auto border border-slate-200 border-t-0 rounded-b-md flex-1 flex flex-col">
        <table className="min-w-full text-sm flex-1">
          <thead>
            <tr className="bg-slate-50 text-slate-500">
              <th className="text-left py-2 px-4 font-normal">Prix/nuit</th>
              <th className="text-center py-2 px-4 font-normal">Nb nuits</th>
              <th className="text-right py-2 pl-4 pr-3 font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {passengers.map((passenger) => (
              <PassengerPriceRow
                key={`${passenger.ageTypeId}-${passenger.position}`}
                priceDetail={passenger}
                nightlyBreakdown={nightlyBreakdown}
                totalNights={totalNights}
              />
            ))}
            {/* Ligne Total */}
            <tr className="bg-slate-50 font-semibold">
              <td
                colSpan={3}
                className="py-2 pr-4 pl-3 text-right text-slate-700"
              >
                TOTAL {ageTypeName}
              </td>
              <td className="py-2 pl-4 pr-3 text-right text-slate-800">
                = {totalForAgeType.toFixed(2)}EUR
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================
// Main Component
// ============================================

const ManualRoomResults = ({
  results,
  onSelect,
  selectedRoomId,
}: ManualRoomResultsProps) => {
  if (results.length === 0) {
    return (
      <div className="text-center py-4 text-slate-500">
        Aucun resultat trouve
      </div>
    );
  }

  const renderStars = (stars: number | undefined) => {
    if (!stars) return null;
    return (
      <div className="flex items-center gap-0.5 ml-2">
        {Array.from({ length: stars }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 mt-4">
      {results.map((hotel) => (
        <BlockTitle
          key={hotel.id}
          title={hotel.title}
          icon={<Building className="w-5 h-5" />}
          defaultFolded={false}
          rightElement={
            <div className="flex items-center gap-2">
              {renderStars(hotel.stars)}
              {hotel.city && (
                <span className="text-sm text-white/80 ml-2">{hotel.city}</span>
              )}
            </div>
          }
        >
          <div className="space-y-4">
            {hotel.availableRooms.map((room) => {
              const isSelected = selectedRoomId === room.roomId;
              const groupedByAgeType = groupPassengersByAgeType(
                room.pricesByAgeType
              );

              return (
                <BlockTitle
                  key={room.roomId}
                  title={`${room.roomName}`}
                  icon={false}
                  color="#5B8FA8"
                  defaultFolded={false}
                  rightElement={
                    <span className="text-sm text-white/80">
                      {room.capacity} pers.
                    </span>
                  }
                  classNames={{
                    container: "pt-0 pb-2 ",
                    content: "bg-white rounded-lg",
                  }}
                >
                  {/* Sections par type d'age */}
                  <div className="flex gap-2">
                    {Array.from(groupedByAgeType.entries()).map(
                      ([ageTypeName, passengers]) => (
                        <AgeTypeSection
                          key={ageTypeName}
                          ageTypeName={ageTypeName}
                          passengers={passengers}
                          nightlyBreakdown={room.nightlyBreakdown}
                          totalNights={room.totalNights}
                        />
                      )
                    )}
                  </div>

                  {/* Total chambre et bouton */}
                  <div
                    className={`flex items-center justify-between mt-4 p-3 rounded-md ${
                      isSelected
                        ? "bg-blue-50 border border-blue-200"
                        : "bg-slate-50"
                    }`}
                  >
                    <div>
                      <span className="text-sm text-slate-500">
                        Total chambre
                      </span>
                      <div className="text-xl font-bold text-slate-800">
                        {room.totalPrice.toFixed(2)}EUR
                      </div>
                      <span className="text-xs text-slate-400">
                        {room.totalNights} nuit{room.totalNights > 1 ? "s" : ""}
                      </span>
                    </div>

                    <Button
                      type="button"
                      onClick={() => onSelect(hotel.id, hotel.title, room)}
                      variant={isSelected ? "primary" : "secondary"}
                      size="sm"
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          Selectionne
                        </>
                      ) : (
                        "Selectionner"
                      )}
                    </Button>
                  </div>
                </BlockTitle>
              );
            })}
          </div>
        </BlockTitle>
      ))}
    </div>
  );
};

export default ManualRoomResults;
