"use client";

import { useState, useRef, useMemo } from "react";
import { Bed, ChevronDown, Plus, Minus, User, Baby } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  RoomPassengerAssignment,
  PassengerWithId,
  RoomTypeOption,
  getPassengerLabel,
} from "@/types/reservation/hotelSearch";
import useSWR from "swr";
import { useClickOutside } from "@/hooks/useClickOutside";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface RoomConfigPopoverProps {
  passengers: PassengerWithId[];
  roomAssignments: RoomPassengerAssignment[];
  onAssignmentsChange: (assignments: RoomPassengerAssignment[]) => void;
  errors?: {
    rooms?: string;
  };
}

const RoomConfigPopover = ({
  passengers,
  roomAssignments,
  onAssignmentsChange,
  errors,
}: RoomConfigPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Fetch room type options from API
  const { data: config } = useSWR("/api/settings/reservation-config", fetcher);

  // Generate room type options combining capacity and category
  const roomTypeOptions: RoomTypeOption[] = useMemo(() => {
    const options: RoomTypeOption[] = [];
    if (config) {
      config.roomCapacities?.forEach((capacity: { enabled: boolean; capacity: number }) => {
        if (capacity.enabled) {
          config.suiteCategories?.forEach((category: { enabled: boolean; label: string }) => {
            if (category.enabled) {
              options.push({
                value: `${capacity.capacity}-${category.label}`,
                label: `${capacity.capacity} personne${
                  capacity.capacity > 1 ? "s" : ""
                } - ${category.label}`,
                capacity: capacity.capacity,
                category: category.label,
              });
            }
          });
        }
      });
    }
    return options;
  }, [config]);

  useClickOutside(popoverRef, () => setIsOpen(false), isOpen);

  // Get which room a passenger is assigned to (excluding current room)
  const getPassengerAssignedRoom = (
    passengerId: string,
    currentRoomIndex: number
  ): number | null => {
    for (let i = 0; i < roomAssignments.length; i++) {
      if (i === currentRoomIndex) continue;
      if (roomAssignments[i].assignedPassengerIds.includes(passengerId)) {
        return i;
      }
    }
    return null;
  };

  // Calculate type-specific index for a passenger
  const getTypeIndex = (passenger: PassengerWithId): number => {
    const sameTypePassengers = passengers.filter(
      (p) => p.type === passenger.type
    );
    return sameTypePassengers.findIndex((p) => p.id === passenger.id);
  };

  const handleAddRoom = () => {
    const newAssignment: RoomPassengerAssignment = {
      roomType: roomTypeOptions[0]?.value || "2-Standard",
      assignedPassengerIds: [],
    };
    onAssignmentsChange([...roomAssignments, newAssignment]);
  };

  const handleRemoveRoom = (index: number) => {
    if (roomAssignments.length > 1) {
      const newAssignments = roomAssignments.filter((_, i) => i !== index);
      onAssignmentsChange(newAssignments);
    }
  };

  const handleRoomTypeChange = (roomIndex: number, roomType: string) => {
    const newAssignments = [...roomAssignments];
    newAssignments[roomIndex] = {
      ...newAssignments[roomIndex],
      roomType,
    };
    onAssignmentsChange(newAssignments);
  };

  const handlePassengerToggle = (roomIndex: number, passengerId: string) => {
    const newAssignments = [...roomAssignments];
    const currentIds = [...newAssignments[roomIndex].assignedPassengerIds];

    if (currentIds.includes(passengerId)) {
      // Remove passenger from room
      newAssignments[roomIndex] = {
        ...newAssignments[roomIndex],
        assignedPassengerIds: currentIds.filter((id) => id !== passengerId),
      };
    } else {
      // Add passenger to room
      newAssignments[roomIndex] = {
        ...newAssignments[roomIndex],
        assignedPassengerIds: [...currentIds, passengerId],
      };
    }

    onAssignmentsChange(newAssignments);
  };

  const getSummary = () => {
    const roomCount = roomAssignments.length;
    const totalAssigned = roomAssignments.reduce(
      (total, assignment) => total + assignment.assignedPassengerIds.length,
      0
    );

    if (roomCount === 0) {
      return "Sélectionner chambres";
    }

    return `${roomCount} chambre${roomCount > 1 ? "s" : ""}, ${totalAssigned} passager${
      totalAssigned > 1 ? "s" : ""
    }`;
  };

  // Get icon for passenger type
  const getPassengerIcon = (type: string) => {
    if (type === "baby") return Baby;
    return User;
  };

  // Get color classes for passenger type
  const getPassengerColorClasses = (type: string) => {
    switch (type) {
      case "adult":
        return {
          bg: "bg-slate-50",
          border: "border-slate-200",
          text: "text-slate-700",
        };
      case "child":
        return {
          bg: "bg-blue-50",
          border: "border-blue-200",
          text: "text-blue-700",
        };
      case "baby":
        return {
          bg: "bg-purple-50",
          border: "border-purple-200",
          text: "text-purple-700",
        };
      default:
        return {
          bg: "bg-slate-50",
          border: "border-slate-200",
          text: "text-slate-700",
        };
    }
  };

  // Group passengers by type for display
  const groupedPassengers = useMemo(() => {
    const groups: Record<string, PassengerWithId[]> = {
      adult: [],
      child: [],
      baby: [],
    };
    passengers.forEach((p) => {
      if (groups[p.type]) {
        groups[p.type].push(p);
      }
    });
    return groups;
  }, [passengers]);

  // Render a single passenger checkbox item
  const renderPassengerItem = (
    passenger: PassengerWithId,
    roomIndex: number,
    assignedPassengerIds: string[]
  ) => {
    const isAssignedToThisRoom = assignedPassengerIds.includes(passenger.id);
    const assignedToOtherRoom = getPassengerAssignedRoom(passenger.id, roomIndex);
    const isDisabled = assignedToOtherRoom !== null;
    const colors = getPassengerColorClasses(passenger.type);
    const typeIndex = getTypeIndex(passenger);
    const Icon = getPassengerIcon(passenger.type);
    const ageLabel = passenger.type === "baby" ? "mois" : "ans";

    return (
      <label
        key={passenger.id}
        className={`flex items-center gap-3 p-2 rounded-md border cursor-pointer transition-colors ${
          isDisabled
            ? "opacity-50 cursor-not-allowed bg-slate-100"
            : isAssignedToThisRoom
            ? `${colors.bg} ${colors.border}`
            : "bg-white border-slate-200 hover:bg-slate-50"
        }`}
      >
        <input
          type="checkbox"
          checked={isAssignedToThisRoom}
          onChange={() =>
            !isDisabled && handlePassengerToggle(roomIndex, passenger.id)
          }
          disabled={isDisabled}
          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        <Icon className={`w-4 h-4 ${colors.text}`} />
        <span
          className={`text-sm ${isDisabled ? "text-slate-400" : "text-slate-700"}`}
        >
          {getPassengerLabel(passenger, typeIndex)}
          {passenger.age !== undefined && ` (${passenger.age} ${ageLabel})`}
          {isDisabled && ` - Chambre ${(assignedToOtherRoom ?? 0) + 1}`}
        </span>
      </label>
    );
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-2 border border-slate-300 rounded-md bg-white hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Bed className="w-4 h-4 text-slate-600" />
          <span className="text-sm font-medium text-slate-700">
            {getSummary()}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-600 transition-transform ${
            isOpen ? "transform rotate-180" : ""
          }`}
        />
      </button>

      {errors?.rooms && (
        <p className="text-red-500 text-sm mt-1">{errors.rooms}</p>
      )}

      {isOpen && (
        <div className="absolute left-0 min-w-[500px] mt-2 max-h-[600px] overflow-y-auto border border-slate-200 rounded-lg bg-white shadow-lg z-50 p-6">
          {passengers.length === 0 ? (
            <p className="text-slate-500 text-center py-4">
              Aucun passager défini. Ajoutez des passagers dans le formulaire
              client.
            </p>
          ) : (
            <div className="space-y-6">
              {roomAssignments.map((assignment, roomIndex) => (
                <div
                  key={roomIndex}
                  className="border border-slate-200 rounded-lg p-4 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-700">
                      Chambre {roomIndex + 1}
                    </h3>
                    {roomAssignments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRoom(roomIndex)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Room Type Selection */}
                  <LabelBlock
                    label="Type de chambre"
                    className={{ containerOuter: "max-w-none" }}
                  >
                    <select
                      value={assignment.roomType}
                      onChange={(e) =>
                        handleRoomTypeChange(roomIndex, e.target.value)
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    >
                      {roomTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </LabelBlock>

                  {/* Passenger Selection */}
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-slate-600">
                      Passagers:
                    </p>

                    {/* Adults */}
                    {groupedPassengers.adult.length > 0 && (
                      <div className="space-y-2">
                        {groupedPassengers.adult.map((passenger) =>
                          renderPassengerItem(passenger, roomIndex, assignment.assignedPassengerIds)
                        )}
                      </div>
                    )}

                    {/* Children */}
                    {groupedPassengers.child.length > 0 && (
                      <div className="space-y-2">
                        {groupedPassengers.child.map((passenger) =>
                          renderPassengerItem(passenger, roomIndex, assignment.assignedPassengerIds)
                        )}
                      </div>
                    )}

                    {/* Babies */}
                    {groupedPassengers.baby.length > 0 && (
                      <div className="space-y-2">
                        {groupedPassengers.baby.map((passenger) =>
                          renderPassengerItem(passenger, roomIndex, assignment.assignedPassengerIds)
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Add room button */}
              <button
                type="button"
                onClick={handleAddRoom}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">Ajouter une chambre</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RoomConfigPopover;
