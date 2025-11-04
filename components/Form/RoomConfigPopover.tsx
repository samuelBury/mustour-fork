"use client";

import { useState, useRef } from "react";
import { Bed, ChevronDown, Users, Baby, Plus, Minus } from "lucide-react";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  HotelRoomConfig,
  RoomTypeOption,
} from "@/types/reservation/hotelSearch";
import useSWR from "swr";
import { useClickOutside } from "@/hooks/useClickOutside";

// SWR fetcher function
const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface RoomConfigPopoverProps {
  rooms: HotelRoomConfig[];
  onRoomsChange: (rooms: HotelRoomConfig[]) => void;
  errors?: {
    rooms?: string;
  };
  maxChildAge?: number;
}

const RoomConfigPopover = ({
  rooms,
  onRoomsChange,
  errors,
  maxChildAge = 18,
}: RoomConfigPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Fetch room type options from API
  const { data: config } = useSWR("/api/settings/reservation-config", fetcher);

  // Generate room type options combining capacity and category
  const roomTypeOptions: RoomTypeOption[] = [];

  if (config) {
    config.roomCapacities?.forEach((capacity: any) => {
      if (capacity.enabled) {
        config.suiteCategories?.forEach((category: any) => {
          if (category.enabled) {
            roomTypeOptions.push({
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

  // Use the custom hook for click outside detection
  useClickOutside(popoverRef, () => setIsOpen(false), isOpen);

  const handleAddRoom = () => {
    const newRoom: HotelRoomConfig = {
      roomType: roomTypeOptions[0]?.value || "2-Standard",
      adults: 1,
      childrens: 0,
      childrenAges: [],
      babies: 0,
      babiesAges: [],
    };
    onRoomsChange([...rooms, newRoom]);
  };

  const handleRemoveRoom = (index: number) => {
    if (rooms.length > 1) {
      const newRooms = rooms.filter((_, i) => i !== index);
      onRoomsChange(newRooms);
    }
  };

  const handleRoomChange = (
    index: number,
    field: keyof HotelRoomConfig,
    value: any
  ) => {
    const newRooms = [...rooms];
    newRooms[index] = {
      ...newRooms[index],
      [field]: value,
    };

    // Adjust age arrays when changing children/babies count
    if (field === "childrens") {
      const newChildrenAges = [...newRooms[index].childrenAges];
      if (value > newChildrenAges.length) {
        // Add missing ages
        for (let i = newChildrenAges.length; i < value; i++) {
          newChildrenAges.push(0);
        }
      } else {
        // Remove extra ages
        newChildrenAges.length = value;
      }
      newRooms[index].childrenAges = newChildrenAges;
    }

    if (field === "babies") {
      const newBabiesAges = [...newRooms[index].babiesAges];
      if (value > newBabiesAges.length) {
        // Add missing ages
        for (let i = newBabiesAges.length; i < value; i++) {
          newBabiesAges.push(0);
        }
      } else {
        // Remove extra ages
        newBabiesAges.length = value;
      }
      newRooms[index].babiesAges = newBabiesAges;
    }

    onRoomsChange(newRooms);
  };

  const handleChildAgeChange = (
    roomIndex: number,
    childIndex: number,
    age: number
  ) => {
    const newRooms = [...rooms];
    newRooms[roomIndex].childrenAges[childIndex] = Math.min(
      maxChildAge,
      Math.max(0, age)
    );
    onRoomsChange(newRooms);
  };

  const handleBabyAgeChange = (
    roomIndex: number,
    babyIndex: number,
    age: number
  ) => {
    const newRooms = [...rooms];
    newRooms[roomIndex].babiesAges[babyIndex] = Math.min(24, Math.max(0, age));
    onRoomsChange(newRooms);
  };

  const getSummary = () => {
    const roomCount = rooms.length;
    const totalGuests = rooms.reduce((total, room) => {
      return total + room.adults + room.childrens + room.babies;
    }, 0);

    if (roomCount === 0) {
      return "Sélectionner chambres";
    }

    return `${roomCount} chambre${
      roomCount > 1 ? "s" : ""
    }, ${totalGuests} personne${totalGuests > 1 ? "s" : ""}`;
  };

  // Room initialization is handled in the parent component (useHotelSearch)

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

      {isOpen && (
        <div className="absolute left-0 min-w-[500px] mt-2 max-h-[600px] overflow-y-auto border border-slate-200 rounded-lg bg-white shadow-lg z-50 p-6">
          <div className="space-y-6">
            {rooms.map((room, roomIndex) => (
              <div
                key={roomIndex}
                className="border border-slate-200 rounded-lg p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-700">
                    Chambre {roomIndex + 1}
                  </h3>
                  {rooms.length > 1 && (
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
                    value={room.roomType}
                    onChange={(e) =>
                      handleRoomChange(roomIndex, "roomType", e.target.value)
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

                {/* All passenger types on same row */}
                <div className="grid grid-cols-3 gap-4">
                  {/* Adults */}
                  <div>
                    <div className="bg-slate-50 p-3 rounded-md border border-slate-200">
                      <LabelBlock
                        label="Adultes"
                        icon={Users}
                        className={{
                          containerOuter: "max-w-none",
                        }}
                      >
                        <Input
                          type="number"
                          min={1}
                          value={room.adults}
                          onChange={(e) =>
                            handleRoomChange(
                              roomIndex,
                              "adults",
                              parseInt(e.target.value) || 1
                            )
                          }
                          className="w-full [&::-webkit-inner-spin-button]:opacity-100"
                        />
                      </LabelBlock>
                    </div>
                  </div>

                  {/* Children with ages below */}
                  <div>
                    <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
                      <LabelBlock
                        label="Enfants"
                        icon={Baby}
                        className={{
                          containerOuter: "max-w-none",
                          label: "bg-blue-500 after:bg-blue-500",
                        }}
                      >
                        <Input
                          type="number"
                          min={0}
                          value={room.childrens}
                          onChange={(e) =>
                            handleRoomChange(
                              roomIndex,
                              "childrens",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="w-full [&::-webkit-inner-spin-button]:opacity-100"
                        />
                      </LabelBlock>
                    </div>

                    {/* Children ages directly below */}
                    {room.childrens > 0 && (
                      <div className="mt-2 space-y-2">
                        {Array.from({ length: room.childrens }).map(
                          (_, childIndex) => (
                            <div
                              key={childIndex}
                              className="bg-blue-50 p-2 rounded-md border border-blue-200"
                            >
                              <LabelBlock
                                label={`Âge enfant ${childIndex + 1}`}
                                className={{
                                  containerOuter: "max-w-none",
                                  label:
                                    "text-xs bg-blue-500 after:bg-blue-500",
                                }}
                              >
                                <Input
                                  type="number"
                                  min={0}
                                  max={maxChildAge}
                                  value={room.childrenAges[childIndex] || 0}
                                  onChange={(e) =>
                                    handleChildAgeChange(
                                      roomIndex,
                                      childIndex,
                                      parseInt(e.target.value) || 0
                                    )
                                  }
                                  className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100"
                                  placeholder="ans"
                                />
                              </LabelBlock>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* Babies with ages below */}
                  <div>
                    <div className="bg-purple-50 p-3 rounded-md border border-purple-200">
                      <LabelBlock
                        label="Bébés"
                        icon={Baby}
                        className={{
                          containerOuter: "max-w-none",
                          label: "bg-purple-500 after:bg-purple-500",
                        }}
                      >
                        <Input
                          type="number"
                          min={0}
                          value={room.babies}
                          onChange={(e) =>
                            handleRoomChange(
                              roomIndex,
                              "babies",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="w-full [&::-webkit-inner-spin-button]:opacity-100"
                        />
                      </LabelBlock>
                    </div>

                    {/* Babies ages directly below */}
                    {room.babies > 0 && (
                      <div className="mt-2 space-y-2">
                        {Array.from({ length: room.babies }).map(
                          (_, babyIndex) => (
                            <div
                              key={babyIndex}
                              className="bg-purple-50 p-2 rounded-md border border-purple-200"
                            >
                              <LabelBlock
                                label={`Âge bébé ${babyIndex + 1}`}
                                className={{
                                  containerOuter: "max-w-none",
                                  label:
                                    "text-xs bg-purple-500 after:bg-purple-500",
                                }}
                              >
                                <Input
                                  type="number"
                                  min={0}
                                  max={24}
                                  value={room.babiesAges[babyIndex] || 0}
                                  onChange={(e) =>
                                    handleBabyAgeChange(
                                      roomIndex,
                                      babyIndex,
                                      parseInt(e.target.value) || 0
                                    )
                                  }
                                  className="w-full text-sm [&::-webkit-inner-spin-button]:opacity-100"
                                  placeholder="mois"
                                />
                              </LabelBlock>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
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
        </div>
      )}
    </div>
  );
};

export default RoomConfigPopover;
