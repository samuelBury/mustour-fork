"use client";

import { Search, Users, Baby, Loader2, CheckCircle } from "lucide-react";
import Button from "@/components/Button";
import { useManualRoomSearch } from "@/hooks/useManualRoomSearch";
import {
  RoomPassengerAssignment,
  PassengerWithId,
  HotelRoomConfig,
  ManualHotelSearchResult,
  ManualRoomSelection,
  getPassengerLabel,
} from "@/types/reservation/hotelSearch";

interface SearchCriteria {
  hotelName?: string;
  rating?: number;
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
}

interface ManualRoomCardProps {
  roomIndex: number;
  assignment: RoomPassengerAssignment;
  passengers: PassengerWithId[];
  searchCriteria: SearchCriteria;
  selection: ManualRoomSelection | null;
  onSearchResults: (roomIndex: number, results: ManualHotelSearchResult[]) => void;
}

const ManualRoomCard = ({
  roomIndex,
  assignment,
  passengers,
  searchCriteria,
  selection,
  onSearchResults,
}: ManualRoomCardProps) => {
  const { isLoading, error, search } = useManualRoomSearch();

  // Get passengers assigned to this room
  const assignedPassengers = passengers.filter((p) =>
    assignment.assignedPassengerIds.includes(p.id)
  );

  // Count by type
  const adults = assignedPassengers.filter((p) => p.type === "adult").length;
  const children = assignedPassengers.filter((p) => p.type === "child");
  const babies = assignedPassengers.filter((p) => p.type === "baby");

  // Build HotelRoomConfig from assignment
  const buildRoomConfig = (): HotelRoomConfig => ({
    roomType: assignment.roomType,
    adults,
    childrens: children.length,
    childrenAges: children.map((c) => c.age ?? 0),
    babies: babies.length,
    babiesAges: babies.map((b) => b.age ?? 0),
  });

  const handleSearch = async () => {
    const roomConfig = buildRoomConfig();

    const results = await search(searchCriteria, roomConfig);
    if (results) {
      onSearchResults(roomIndex, results);
    }
  };

  const getTypeIndex = (passenger: PassengerWithId): number => {
    const sameTypePassengers = assignedPassengers.filter(
      (p) => p.type === passenger.type
    );
    return sameTypePassengers.findIndex((p) => p.id === passenger.id);
  };

  const hasSelection = selection !== null;
  const hasDates = searchCriteria.checkInDate && searchCriteria.checkOutDate;
  const canSearch = assignedPassengers.length > 0 && hasDates;

  return (
    <div
      className={`border rounded-lg overflow-hidden ${
        hasSelection
          ? "border-green-300 bg-green-50"
          : "border-slate-200 bg-white"
      }`}
    >
      {/* Header */}
      <div
        className={`px-4 py-3 border-b ${
          hasSelection
            ? "bg-green-100 border-green-200"
            : "bg-slate-50 border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-800">
              Chambre {roomIndex + 1}
            </span>
            {hasSelection && (
              <div className="flex items-center gap-1 text-green-600 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>{selection.hotelTitle}</span>
              </div>
            )}
          </div>

          {/* Passengers summary */}
          <div className="flex items-center gap-3 text-sm text-slate-600">
            {adults > 0 && (
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{adults}</span>
              </div>
            )}
            {children.length > 0 && (
              <div className="flex items-center gap-1 text-blue-600">
                <Users className="w-3.5 h-3.5" />
                <span>{children.length}</span>
              </div>
            )}
            {babies.length > 0 && (
              <div className="flex items-center gap-1 text-purple-600">
                <Baby className="w-4 h-4" />
                <span>{babies.length}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Passengers list */}
        {assignedPassengers.length > 0 ? (
          <div className="mb-4">
            <div className="text-sm text-slate-500 mb-2">Passagers:</div>
            <div className="flex flex-wrap gap-2">
              {assignedPassengers.map((passenger) => {
                const typeIndex = getTypeIndex(passenger);
                const ageLabel = passenger.type === "baby" ? "mois" : "ans";

                return (
                  <span
                    key={passenger.id}
                    className={`text-xs px-2 py-1 rounded ${
                      passenger.type === "adult"
                        ? "bg-slate-100 text-slate-700"
                        : passenger.type === "child"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {getPassengerLabel(passenger, typeIndex)}
                    {passenger.age !== undefined &&
                      ` (${passenger.age} ${ageLabel})`}
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mb-4 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded">
            Aucun passager assigne a cette chambre
          </div>
        )}

        {/* Date validation error */}
        {!hasDates && assignedPassengers.length > 0 && (
          <div className="mb-3 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
            Veuillez renseigner les dates d'arrivee et de depart
          </div>
        )}

        {/* Search button */}
        <Button
          type="button"
          onClick={handleSearch}
          disabled={!canSearch || isLoading}
          variant="primary"
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Recherche en cours...
            </>
          ) : (
            <>
              <Search className="w-4 h-4 mr-2" />
              Rechercher
            </>
          )}
        </Button>

        {/* Error */}
        {error && (
          <div className="mt-3 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManualRoomCard;
