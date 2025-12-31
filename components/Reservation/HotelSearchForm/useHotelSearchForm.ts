"use client";

import { useState, useCallback, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  RoomFilter,
  RoomSlot,
  createRoomSlot,
  PassengerInfo,
  getPassengerId,
  hotelSearchFormSchema,
  HotelSearchFormData,
  HotelSearchFormState,
} from "./types";

interface UseHotelSearchFormProps {
  initialRoomCount?: number;
  passengers?: PassengerInfo[];
}

interface UseHotelSearchFormReturn {
  // React Hook Form
  register: ReturnType<typeof useForm<HotelSearchFormData>>["register"];
  control: ReturnType<typeof useForm<HotelSearchFormData>>["control"];

  // Form fields
  checkInDate: string;
  setCheckInDate: (value: string) => void;
  checkOutDate: string;
  setCheckOutDate: (value: string) => void;
  location: string;
  setLocation: (value: string) => void;
  stars: number | null;
  setStars: (value: number | null) => void;

  // Rooms
  rooms: RoomSlot[];
  roomCount: number;
  handleRoomCountChange: (newCount: number) => void;

  // Room selection
  selectedRoomIndices: number[];
  toggleRoomSelection: (roomIndex: number) => void;
  selectAllRooms: () => void;
  deselectAllRooms: () => void;

  // Filter
  currentFilter: RoomFilter;
  updateCurrentFilter: (updates: Partial<RoomFilter>) => void;
  updateOptions: (options: string[]) => void;
  applyFilterToSelectedRooms: () => void;

  // Passenger assignment
  selectedPassengerIds: string[];
  togglePassengerSelection: (passengerId: string) => void;
  assignPassengersToRoom: (roomIndex: number) => void;
  removePassengerFromRoom: (roomIndex: number, passengerId: string) => void;
  isPassengerAssigned: (passengerId: string) => boolean;
  isPassengerSelected: (passengerId: string) => boolean;
  getPassengerRoomIndex: (passengerId: string) => number | null;
  unassignedPassengers: PassengerInfo[];

  // Form state
  formState: HotelSearchFormState;
}

export const useHotelSearchForm = ({
  initialRoomCount = 1,
  passengers = [],
}: UseHotelSearchFormProps = {}): UseHotelSearchFormReturn => {
  // React Hook Form setup
  const { register, control, watch, setValue, getValues } =
    useForm<HotelSearchFormData>({
      resolver: zodResolver(hotelSearchFormSchema),
      defaultValues: {
        checkInDate: new Date().toISOString().split("T")[0],
        checkOutDate: new Date(Date.now() + 7 * 86400000)
          .toISOString()
          .split("T")[0],
        location: "",
        stars: null,
        rooms: Array.from({ length: initialRoomCount }, (_, i) =>
          createRoomSlot(i)
        ),
        selectedRoomIndices: Array.from(
          { length: initialRoomCount },
          (_, i) => i
        ),
      },
    });

  // useFieldArray for rooms management
  const { replace } = useFieldArray({
    control,
    name: "rooms",
  });

  // Watch form values
  const rooms = watch("rooms") as RoomSlot[];
  const selectedRoomIndices = watch("selectedRoomIndices");

  // Current filter being edited (for batch application)
  const [currentFilter, setCurrentFilter] = useState<RoomFilter>({
    roomType: "",
    view: "",
    options: [],
  });

  // Selected passengers for assignment (UI state)
  const [selectedPassengerIds, setSelectedPassengerIds] = useState<string[]>(
    []
  );

  // Room count management
  const handleRoomCountChange = useCallback(
    (newCount: number) => {
      const currentRooms = getValues("rooms");
      const currentCount = currentRooms.length;

      if (newCount > currentCount) {
        // Add new rooms
        const newRooms = Array.from(
          { length: newCount - currentCount },
          (_, i) => createRoomSlot(currentCount + i)
        );
        replace([...currentRooms, ...newRooms]);

        // Also select the new rooms
        const currentSelected = getValues("selectedRoomIndices");
        const newIndices = Array.from(
          { length: newCount - currentCount },
          (_, i) => currentCount + i
        );
        setValue("selectedRoomIndices", [...currentSelected, ...newIndices]);
      } else if (newCount < currentCount) {
        // Remove rooms from the end
        replace(currentRooms.slice(0, newCount));

        // Remove from selected indices
        const currentSelected = getValues("selectedRoomIndices");
        setValue(
          "selectedRoomIndices",
          currentSelected.filter((index) => index < newCount)
        );
      }
    },
    [getValues, setValue, replace]
  );

  // Toggle room selection
  const toggleRoomSelection = useCallback(
    (roomIndex: number) => {
      const currentSelected = getValues("selectedRoomIndices");
      if (currentSelected.includes(roomIndex)) {
        setValue(
          "selectedRoomIndices",
          currentSelected.filter((i) => i !== roomIndex)
        );
      } else {
        setValue("selectedRoomIndices", [...currentSelected, roomIndex]);
      }
    },
    [getValues, setValue]
  );

  // Select all rooms
  const selectAllRooms = useCallback(() => {
    const currentRooms = getValues("rooms");
    setValue(
      "selectedRoomIndices",
      currentRooms.map((_, i) => i)
    );
  }, [getValues, setValue]);

  // Deselect all rooms
  const deselectAllRooms = useCallback(() => {
    setValue("selectedRoomIndices", []);
  }, [setValue]);

  // Apply current filter to selected rooms
  const applyFilterToSelectedRooms = useCallback(() => {
    const currentRooms = getValues("rooms");
    const currentSelected = getValues("selectedRoomIndices");

    const updatedRooms = currentRooms.map((room) => {
      if (currentSelected.includes(room.index)) {
        return {
          ...room,
          filter: { ...currentFilter },
        };
      }
      return room;
    });

    replace(updatedRooms);
  }, [getValues, replace, currentFilter]);

  // Update current filter
  const updateCurrentFilter = useCallback((updates: Partial<RoomFilter>) => {
    setCurrentFilter((prev) => ({ ...prev, ...updates }));
  }, []);

  // Update amenities in current filter
  const updateOptions = useCallback((options: string[]) => {
    setCurrentFilter((prev) => ({ ...prev, options }));
  }, []);

  // Passenger assignment
  const togglePassengerSelection = useCallback((passengerId: string) => {
    setSelectedPassengerIds((prev) => {
      if (prev.includes(passengerId)) {
        return prev.filter((id) => id !== passengerId);
      }
      return [...prev, passengerId];
    });
  }, []);

  // Assign selected passengers to a room
  const assignPassengersToRoom = useCallback(
    (roomIndex: number) => {
      if (selectedPassengerIds.length === 0) return;

      const currentRooms = getValues("rooms");

      const updatedRooms = currentRooms.map((room) => {
        // Remove all selected passengers from all rooms
        const filteredPassengers = room.assignedPassengerIds.filter(
          (id) => !selectedPassengerIds.includes(id)
        );

        // Add all selected passengers to the target room
        if (room.index === roomIndex) {
          return {
            ...room,
            assignedPassengerIds: [
              ...filteredPassengers,
              ...selectedPassengerIds,
            ],
          };
        }

        return {
          ...room,
          assignedPassengerIds: filteredPassengers,
        };
      });

      replace(updatedRooms);

      // Clear selection after assignment
      setSelectedPassengerIds([]);
    },
    [selectedPassengerIds, getValues, replace]
  );

  // Remove passenger from a room
  const removePassengerFromRoom = useCallback(
    (roomIndex: number, passengerId: string) => {
      const currentRooms = getValues("rooms");

      const updatedRooms = currentRooms.map((room) => {
        if (room.index === roomIndex) {
          return {
            ...room,
            assignedPassengerIds: room.assignedPassengerIds.filter(
              (id) => id !== passengerId
            ),
          };
        }
        return room;
      });

      replace(updatedRooms);
    },
    [getValues, replace]
  );

  // Check if a passenger is assigned to any room
  const isPassengerAssigned = useCallback(
    (passengerId: string): boolean => {
      const currentRooms = getValues("rooms");
      return currentRooms.some((room) =>
        room.assignedPassengerIds.includes(passengerId)
      );
    },
    [getValues]
  );

  // Check if a passenger is selected
  const isPassengerSelected = useCallback(
    (passengerId: string): boolean => {
      return selectedPassengerIds.includes(passengerId);
    },
    [selectedPassengerIds]
  );

  // Get room index where passenger is assigned
  const getPassengerRoomIndex = useCallback(
    (passengerId: string): number | null => {
      const currentRooms = getValues("rooms");
      const room = currentRooms.find((r) =>
        r.assignedPassengerIds.includes(passengerId)
      );
      return room ? room.index : null;
    },
    [getValues]
  );

  // Get unassigned passengers
  const unassignedPassengers = useMemo(() => {
    const assignedIds = new Set(rooms.flatMap((r) => r.assignedPassengerIds));
    return passengers.filter((p) => !assignedIds.has(getPassengerId(p)));
  }, [rooms, passengers]);

  const location = watch("location");
  const stars = watch("stars");
  const checkInDate = watch("checkInDate");
  const checkOutDate = watch("checkOutDate");

  // Form state for submission
  const formState = useMemo(
    () => ({
      checkInDate,
      checkOutDate,
      location,
      stars,
      rooms,
      selectedRoomIndices,
    }),
    [rooms, selectedRoomIndices, location, stars, checkInDate, checkOutDate]
  );

  return {
    // React Hook Form
    register,
    control,

    // Form fields (controlled through watch)
    checkInDate: watch("checkInDate"),
    setCheckInDate: (value: string) => setValue("checkInDate", value),
    checkOutDate: watch("checkOutDate"),
    setCheckOutDate: (value: string) => setValue("checkOutDate", value),
    location: watch("location"),
    setLocation: (value: string) => setValue("location", value),
    stars: watch("stars"),
    setStars: (value: number | null) => setValue("stars", value),

    // Rooms
    rooms,
    roomCount: rooms.length,
    handleRoomCountChange,

    // Room selection
    selectedRoomIndices,
    toggleRoomSelection,
    selectAllRooms,
    deselectAllRooms,

    // Filter
    currentFilter,
    updateCurrentFilter,
    updateOptions,
    applyFilterToSelectedRooms,

    // Passenger assignment
    selectedPassengerIds,
    togglePassengerSelection,
    assignPassengersToRoom,
    removePassengerFromRoom,
    isPassengerAssigned,
    isPassengerSelected,
    getPassengerRoomIndex,
    unassignedPassengers,

    // Form state
    formState,
  };
};
