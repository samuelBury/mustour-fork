"use client";

import { useState, useCallback } from "react";
import ManualRoomCard from "./ManualRoomCard";
import {
  RoomPassengerAssignment,
  PassengerWithId,
  ManualRoomSelection,
  ManualHotelSearchResult,
} from "@/types/reservation/hotelSearch";

interface SearchCriteria {
  hotelName?: string;
  rating?: number;
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
}

interface ManualRoomSearchListProps {
  roomAssignments: RoomPassengerAssignment[];
  passengers: PassengerWithId[];
  searchCriteria: SearchCriteria;
  onResultsChange?: (results: Map<number, ManualHotelSearchResult[]>, activeRoomIndex: number | null) => void;
  selections?: Map<number, ManualRoomSelection>;
  onSelection?: (selection: ManualRoomSelection) => void;
}

const ManualRoomSearchList = ({
  roomAssignments,
  passengers,
  searchCriteria,
  onResultsChange,
  selections = new Map(),
  onSelection,
}: ManualRoomSearchListProps) => {
  const [searchResultsMap, setSearchResultsMap] = useState<Map<number, ManualHotelSearchResult[]>>(
    new Map()
  );

  // Filter rooms that have assigned passengers
  const roomsWithPassengers = roomAssignments.filter(
    (assignment) => assignment.assignedPassengerIds.length > 0
  );

  const handleSearchResults = useCallback(
    (roomIndex: number, results: ManualHotelSearchResult[]) => {
      const newResults = new Map(searchResultsMap);
      newResults.set(roomIndex, results);
      setSearchResultsMap(newResults);
      onResultsChange?.(newResults, roomIndex);
    },
    [searchResultsMap, onResultsChange]
  );

  if (roomsWithPassengers.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-lg">
        Assignez des passagers aux chambres pour commencer la recherche manuelle
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-600">
        {roomsWithPassengers.length} chambre
        {roomsWithPassengers.length > 1 ? "s" : ""} a rechercher
      </div>

      {/* Grid layout: chambres cote a cote */}
      <div className="grid grid-cols-2 gap-4">
        {roomAssignments.map((assignment, index) => {
          // Skip rooms without passengers
          if (assignment.assignedPassengerIds.length === 0) {
            return null;
          }

          return (
            <ManualRoomCard
              key={index}
              roomIndex={index}
              assignment={assignment}
              passengers={passengers}
              searchCriteria={searchCriteria}
              selection={selections.get(index) ?? null}
              onSearchResults={handleSearchResults}
            />
          );
        })}
      </div>

      {/* Selection summary */}
      {selections.size > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-sm font-medium text-blue-800 mb-2">
            Resume des selections
          </div>
          <div className="space-y-1">
            {Array.from(selections.values()).map((sel) => (
              <div
                key={sel.roomIndex}
                className="text-sm text-blue-700 flex justify-between"
              >
                <span>
                  Chambre {sel.roomIndex + 1}: {sel.hotelTitle} - {sel.room.roomName}
                </span>
                <span className="font-medium">
                  {sel.room.totalPrice.toFixed(2)} EUR
                </span>
              </div>
            ))}
            <div className="pt-2 mt-2 border-t border-blue-200 flex justify-between font-semibold text-blue-800">
              <span>Total</span>
              <span>
                {Array.from(selections.values())
                  .reduce((sum, sel) => sum + sel.room.totalPrice, 0)
                  .toFixed(2)}{" "}
                EUR
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManualRoomSearchList;
