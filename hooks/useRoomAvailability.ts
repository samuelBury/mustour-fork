"use client";

import { useState, useCallback } from "react";
import useSWR, { mutate } from "swr";
import { PricingType } from "@prisma/client";
import { RoomAvailability, RoomAvailabilityFormData } from "@/types/hosting";
import {
  getRoomAvailabilities,
  checkRoomAvailabilityExists,
  getRoomAvailabilitiesByType,
} from "@/actions/room-availability";
import { RoomType } from "@/types/hostingPricing";

interface UseRoomAvailabilityParams {
  periodId: string | null;
  subPeriodId: string | null;
  hostingId: string;
  pricingType: PricingType;
  pricingTypes?: PricingType[];
}

export function useRoomAvailability({
  periodId,
  subPeriodId,
  hostingId,
  pricingType,
  pricingTypes,
}: UseRoomAvailabilityParams) {
  const [isInitializing, setIsInitializing] = useState(false);

  // Key for SWR caching - include pricingType in a more prominent position
  const swrKey =
    periodId || subPeriodId
      ? `/api/room-availability/${hostingId}/${pricingType}/${
          periodId || "null"
        }/${subPeriodId || "null"}`
      : null;

  // Fetch room availabilities
  const { data, error, isLoading } = useSWR(
    swrKey,
    async () => {
      return await getRoomAvailabilities(
        periodId,
        subPeriodId,
        pricingType,
        hostingId
      );
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 0, // Ensure fresh data for each pricing type
    }
  );

  // Check if availabilities exist
  const { data: hasAvailabilities } = useSWR(
    swrKey ? `${swrKey}/exists` : null,
    async () => {
      return await checkRoomAvailabilityExists(
        periodId,
        subPeriodId,
        pricingType
      );
    }
  );

  // Get availabilities by type (for display)
  const { data: availabilitiesByType } = useSWR(
    swrKey ? `${swrKey}/by-type` : null,
    async () => {
      return await getRoomAvailabilitiesByType(
        periodId,
        subPeriodId,
        pricingTypes || [pricingType]
      );
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 0, // Ensure fresh data
    }
  );

  // Helper function to check if two date ranges overlap
  const datesOverlap = (
    start1: Date | string | null,
    end1: Date | string | null,
    start2: Date | string | null,
    end2: Date | string | null
  ): boolean => {
    // If any dates are null (SALE case), consider them as overlapping
    if (!start1 || !end1 || !start2 || !end2) return true;

    const s1 = new Date(start1);
    const e1 = new Date(end1);
    const s2 = new Date(start2);
    const e2 = new Date(end2);

    // Check if dates are valid
    if (isNaN(s1.getTime()) || isNaN(e1.getTime()) || isNaN(s2.getTime()) || isNaN(e2.getTime())) {
      console.warn("Invalid dates in overlap check:", { start1, end1, start2, end2 });
      return true; // Consider as overlapping if dates are invalid
    }

    return s1 <= e2 && s2 <= e1;
  };

  const getAvailableRoomCount = (
    room: RoomType,
    currentPeriodStartDate?: Date | null,
    currentPeriodEndDate?: Date | null,
    excludeAllotmentId?: string
  ) => {
    if (!availabilitiesByType) return room.totalRooms;

    const roomAvailabilities = availabilitiesByType.filter(
      (a) => a.roomTypeId === room.id
    );
    
    // Debug: Vérifier les données
    console.log("Room availabilities for", room.name, ":", roomAvailabilities);
    console.log("Current period dates:", currentPeriodStartDate, currentPeriodEndDate);

    let totalAllocated = 0;

    for (const availability of roomAvailabilities) {
      // Exclure l'allotment en cours d'édition
      if (excludeAllotmentId && availability.id === excludeAllotmentId) {
        continue;
      }

      if (availability.pricingType === "SALE") {
        // SALE prend toute la période (startDate et endDate sont null)
        totalAllocated += availability.quantity;
      } else if (availability.pricingType === "ALLOTMENT") {
        // Pour ALLOTMENT, vérifier les chevauchements de dates
        console.log("Checking ALLOTMENT availability:", {
          availabilityDates: { start: availability.startDate, end: availability.endDate },
          currentDates: { start: currentPeriodStartDate, end: currentPeriodEndDate },
          hasAvailabilityDates: !!(availability.startDate && availability.endDate),
          hasCurrentDates: !!(currentPeriodStartDate && currentPeriodEndDate)
        });
        
        if (currentPeriodStartDate && currentPeriodEndDate) {
          const overlaps = datesOverlap(
            availability.startDate,
            availability.endDate,
            currentPeriodStartDate,
            currentPeriodEndDate
          );
          
          console.log("Overlap result:", overlaps, "for quantity:", availability.quantity);

          if (overlaps) {
            totalAllocated += availability.quantity;
          }
        } else {
          // Si pas de dates de période spécifiées, compter tous les allotments
          console.log("No current period dates, counting all allotments");
          totalAllocated += availability.quantity;
        }
      }
    }

    return Math.max(0, room.totalRooms - totalAllocated);
  };

  // Initialize room availability data
  const initializeAvailabilities = useCallback(async () => {
    if (!swrKey) return;

    setIsInitializing(true);
    try {
      const newData = await getRoomAvailabilities(
        periodId,
        subPeriodId,
        pricingType,
        hostingId
      );

      // Update SWR cache
      mutate(swrKey, newData);

      return newData;
    } finally {
      setIsInitializing(false);
    }
  }, [periodId, subPeriodId, pricingTypes, pricingType, hostingId, swrKey]);

  // Refresh all related data
  const refreshAvailabilities = useCallback(async () => {
    if (!swrKey) return;

    await Promise.all([
      mutate(swrKey),
      mutate(`${swrKey}/exists`),
      mutate(`${swrKey}/by-type`),
    ]);
  }, [swrKey]);

  // Update specific room availability
  const updateRoomQuantity = useCallback(
    (roomTypeId: string, quantity: number) => {
      if (!data) return;

      const updatedData: RoomAvailabilityFormData = {
        ...data,
        availabilities: data.availabilities.map((a: RoomAvailability) =>
          a.roomTypeId === roomTypeId
            ? { ...a, quantity, selected: quantity > 0 }
            : a
        ),
      };

      // Optimistic update
      mutate(swrKey, updatedData, false);
    },
    [data, swrKey]
  );

  // Toggle room selection
  const toggleRoomSelection = useCallback(
    (roomTypeId: string) => {
      if (!data) return;

      const updatedData: RoomAvailabilityFormData = {
        ...data,
        availabilities: data.availabilities.map((a) =>
          a.roomTypeId === roomTypeId ? { ...a, selected: !a.selected } : a
        ),
      };

      // Optimistic update
      mutate(swrKey, updatedData, false);
    },
    [data, swrKey]
  );

  return {
    // Data
    availabilityData: data,
    availabilitiesByType,
    hasAvailabilities: hasAvailabilities || false,

    // Loading states
    isLoading,
    isInitializing,
    error,
    getAvailableRoomCount,

    // Actions
    initializeAvailabilities,
    refreshAvailabilities,
    updateRoomQuantity,
    toggleRoomSelection,
  };
}
