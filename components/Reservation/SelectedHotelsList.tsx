"use client";

import { useState } from "react";
import { Trash2, Hotel, Calendar, Euro, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Button from "@/components/Button";
import { HotelSelectionDataWithId } from "@/types/reservation/hotelSelection";
import BlockTitle from "@/components/BlockTitle";

interface SelectedHotelsListProps {
  selections: HotelSelectionDataWithId[];
  onRemove: (selectionId: string) => void;
}

export default function SelectedHotelsList({
  selections,
  onRemove,
}: SelectedHotelsListProps) {
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  if (selections.length === 0) {
    return null;
  }

  const formatDateRange = (checkIn: string, checkOut: string) => {
    try {
      const start = format(new Date(checkIn), "d MMM", { locale: fr });
      const end = format(new Date(checkOut), "d MMM yyyy", { locale: fr });
      return `Du ${start} au ${end}`;
    } catch {
      return `${checkIn} - ${checkOut}`;
    }
  };

  const toggleItem = (selectionId: string) => {
    setOpenItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(selectionId)) {
        newSet.delete(selectionId);
      } else {
        newSet.add(selectionId);
      }
      return newSet;
    });
  };

  return (
    <BlockTitle title="Hébergements sélectionnés" icon={<Hotel />}>
      <div className="space-y-2 w-full">
        {selections.map((selection) => {
          const isOpen = openItems.has(selection.selectionId);

          return (
            <div
              key={selection.selectionId}
              className="border rounded-lg mb-2 px-4"
            >
              <div
                className="flex justify-between items-center w-full py-4 cursor-pointer hover:no-underline"
                onClick={() => toggleItem(selection.selectionId)}
              >
                <div className="flex justify-between items-center w-full pr-4">
                  <div className="flex flex-col items-start text-left">
                    <h4 className="font-semibold text-base">
                      {selection.hotelTitle}
                    </h4>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {formatDateRange(
                          selection.checkInDate,
                          selection.checkOutDate
                        )}
                      </span>
                      <span>
                        {selection.combination.rooms.length} chambre
                        {selection.combination.rooms.length > 1 ? "s" : ""}
                      </span>
                      {selection.combination.totalNights && (
                        <span>
                          {selection.combination.totalNights} nuit
                          {selection.combination.totalNights > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-bold text-lg flex items-center gap-1">
                      <Euro size={18} />
                      {selection.combination.totalPrice.toFixed(2)}
                    </span>
                    <Button
                      variant="transparent"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(selection.selectionId);
                      }}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 size={18} />
                    </Button>
                    <ChevronDown
                      size={20}
                      className={`transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </div>
              </div>

              {isOpen && (
                <div className="pt-4 pb-2">
                <div className="space-y-4">
                  {/* Liste des chambres */}
                  <div>
                    <h5 className="font-semibold text-sm mb-2">Chambres:</h5>
                    <div className="space-y-2">
                      {selection.combination.rooms.map((room, idx) => (
                        <div
                          key={idx}
                          className="border-l-2 border-blue-500 pl-3 py-1"
                        >
                          <div className="flex justify-between">
                            <span className="font-medium">{room.roomName}</span>
                            <span className="text-gray-600">
                              Capacité: {room.capacity}
                            </span>
                          </div>
                          {room.prices && room.prices.length > 0 && (
                            <div className="text-sm text-gray-500 mt-1">
                              {room.prices.map((price, pIdx) => (
                                <span key={pIdx} className="mr-3">
                                  {price.ageTypeName} (x{price.position}):{" "}
                                  {price.salePrice}€
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Breakdown nuit par nuit */}
                  {selection.combination.nightlyBreakdown &&
                    selection.combination.nightlyBreakdown.length > 0 && (
                      <div>
                        <h5 className="font-semibold text-sm mb-2">
                          Détail par nuit:
                        </h5>
                        <div className="space-y-1 text-sm">
                          {selection.combination.nightlyBreakdown.map(
                            (night, idx) => (
                              <div
                                key={idx}
                                className="flex justify-between py-1 border-b"
                              >
                                <span>
                                  {format(new Date(night.date), "d MMM yyyy", {
                                    locale: fr,
                                  })}
                                  {night.sourceName && (
                                    <span className="text-gray-500 ml-2">
                                      ({night.sourceName})
                                    </span>
                                  )}
                                </span>
                                <span className="font-medium">
                                  {night.totalNightPrice.toFixed(2)}€
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </BlockTitle>
  );
}
