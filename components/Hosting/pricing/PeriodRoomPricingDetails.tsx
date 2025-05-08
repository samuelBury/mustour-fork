"use client";

import { useState } from "react";
import useSWR from "swr";
import { ChevronDown, ChevronRight, Loader2, AlertCircle } from "lucide-react";
import { fetcher } from "@/utils/request";
import Button from "@/components/Button";
import type { RoomTypeWithPricingDetails } from "@/types/hostingPricingDetails";

interface PeriodRoomPricingDetailsProps {
  hostingId: string;
  periodId: string;
  periodName: string;
}

interface RoomTypeSectionDisplayProps {
  roomTypeWithPricing: RoomTypeWithPricingDetails;
}

function RoomTypeSectionDisplay({
  roomTypeWithPricing,
}: RoomTypeSectionDisplayProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openCombinations, setOpenCombinations] = useState<
    Record<string, boolean>
  >({});

  const toggleSelf = () => setIsOpen((prev) => !prev);
  const toggleCombination = (combinationId: string) => {
    setOpenCombinations((prev) => ({
      ...prev,
      [combinationId]: !prev[combinationId],
    }));
  };

  return (
    <div className="border rounded-md bg-white">
      <Button
        variant="transparent"
        onClick={toggleSelf}
        className="w-full p-3 flex justify-between items-center text-left hover:bg-gray-50 focus:outline-none"
      >
        <span className="font-medium text-gray-800">
          {roomTypeWithPricing.name}
        </span>
        {isOpen ? (
          <ChevronDown className="w-5 h-5 text-gray-600" />
        ) : (
          <ChevronRight className="w-5 h-5 text-gray-600" />
        )}
      </Button>
      {isOpen && (
        <div className="p-3 border-t">
          {roomTypeWithPricing.combinations.length === 0 && (
            <p className="text-sm text-gray-500">
              Aucune combinaison de prix définie pour cette chambre et période.
            </p>
          )}
          {roomTypeWithPricing.combinations.length > 0 && (
            <div className="space-y-2">
              {roomTypeWithPricing.combinations.map((combo) => (
                <div key={combo.id} className="border rounded-sm">
                  <Button
                    onClick={() => toggleCombination(combo.id)}
                    className="w-full p-2 flex justify-between items-center text-left bg-gray-50 hover:bg-gray-100 focus:outline-none"
                  >
                    <span className="text-sm font-medium text-gray-700">
                      {combo.name}
                    </span>
                    {openCombinations[combo.id] ? (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    )}
                  </Button>
                  {openCombinations[combo.id] && (
                    <div className="p-2 border-t bg-white">
                      {combo.ageTypePrices.length > 0 ? (
                        <ul className="space-y-1 text-xs">
                          {combo.ageTypePrices.map((price, index) => (
                            <li
                              key={`${price.ageTypeId}-${index}`}
                              className="grid grid-cols-3 gap-1 items-center"
                            >
                              <span className="text-gray-600 truncate col-span-1">
                                {price.count > 1 ? `${price.count}x ` : ""}
                                {price.ageTypeName}
                              </span>
                              <span className="text-gray-800 text-right">
                                A:{" "}
                                {price.purchasePrice !== null
                                  ? price.purchasePrice.toFixed(2)
                                  : "-"}
                              </span>
                              <span className="text-gray-800 text-right">
                                V:{" "}
                                {price.sellingPrice !== null
                                  ? price.sellingPrice.toFixed(2)
                                  : "-"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-gray-500">
                          Aucun détail de prix pour cette combinaison.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PeriodRoomPricingDetails({
  hostingId,
  periodId,
  periodName,
}: PeriodRoomPricingDetailsProps) {
  const {
    data: roomTypesWithPricing,
    error,
    isLoading,
  } = useSWR<RoomTypeWithPricingDetails[]>(
    hostingId && periodId
      ? `/api/hostings/period-pricing-summary?periodId=${periodId}&hostingId=${hostingId}`
      : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center text-sm text-gray-500">
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Chargement des détails des prix...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600 bg-red-50 rounded-md">
        <AlertCircle className="w-4 h-4 mr-2 inline" />
        Erreur chargement des détails des prix.
      </div>
    );
  }

  if (!roomTypesWithPricing || roomTypesWithPricing.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-500">
        Aucun type de chambre ou prix défini pour cette période.
      </div>
    );
  }

  return (
    <div className="space-y-3 my-4">
      <h4 className="text-base font-semibold text-gray-700">
        Prix pour: {periodName}
      </h4>
      {roomTypesWithPricing.map((roomType) => (
        <RoomTypeSectionDisplay
          key={roomType.id}
          roomTypeWithPricing={roomType}
        />
      ))}
    </div>
  );
}
