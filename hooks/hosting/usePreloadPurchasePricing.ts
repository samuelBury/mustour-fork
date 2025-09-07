"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { 
  PricingDate, 
  RoomPricingApiResponse, 
  RoomPricing, 
  AgeTypeFormData, 
  RoomType,
  AgeTypePrice 
} from "@/types/hostingPricing";

interface RoomPricingData {
  roomId: string;
  roomName: string;
  basePrice: number;
  minimumPrice: number;
  ageTypePrices: Array<{
    ageTypeId: string;
    ageTypeName: string;
    price: number;
    position: number;
  }>;
}

interface PreloadedDatePricing {
  date: string; // ISO date string
  dateId: string;
  hasData: boolean;
  rooms: RoomPricingData[];
  isLoaded: boolean;
  error?: string;
}

interface PreloadPurchasePricingState {
  purchaseDates: Record<string, PreloadedDatePricing>; // Key: ISO date string
  summary: {
    totalDates: number;
    loadedDates: number;
    datesWithData: number;
    totalRooms: number;
    totalAgeTypes: number;
  };
  isLoading: boolean;
  isPreloadComplete: boolean;
  error?: string;
}

interface UsePreloadPurchasePricingProps {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  purchaseDatesData?: PricingDate[];
  enabled?: boolean; // Allow disabling the preload
}

// Fetcher function for SWR
const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch pricing data");
  }
  return response.json();
};


/**
 * Hook to preload all PURCHASE pricing data asynchronously
 * This data will be available across all tabs for faster navigation
 */
export const usePreloadPurchasePricing = ({
  hostingId,
  periodId,
  subPeriodId,
  purchaseDatesData = [],
  enabled = true,
}: UsePreloadPurchasePricingProps): PreloadPurchasePricingState => {
  // Create a concatenated key for SWR
  const swrKeys = useMemo(() => {
    if (!enabled || !hostingId || !periodId || !purchaseDatesData || purchaseDatesData.length === 0) {
      return [];
    }
    
    return purchaseDatesData
      .filter(dateData => dateData.hasData)
      .map(dateData => {
        const dateParam = `&pricingDateId=${dateData.id}`;
        const subPeriodParam = subPeriodId ? `&subPeriodId=${subPeriodId}` : "";
        return `/api/room-pricing?hostingId=${hostingId}&periodId=${periodId}${subPeriodParam}&pricingType=PURCHASE${dateParam}`;
      });
  }, [enabled, hostingId, periodId, subPeriodId, purchaseDatesData]);

  // Use SWR with multiple keys
  const { data: swrData, error: swrError } = useSWR(
    enabled && swrKeys.length > 0 ? swrKeys : null,
    async (urls: string[]) => {
      const promises = urls.map(url => fetcher(url));
      const results = await Promise.allSettled(promises);
      
      return results.map((result, index) => ({
        url: urls[index],
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null,
      }));
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60000,
    }
  );

  // Process and aggregate all the pricing data
  const processedData = useMemo((): PreloadPurchasePricingState => {
    let loadedDates = 0;
    let datesWithData = 0;
    let totalRooms = 0;
    let totalAgeTypes = new Set<string>();
    
    // Initialize all dates from purchaseDatesData
    const allPurchaseDates: Record<string, PreloadedDatePricing> = {};
    
    // Process SWR data
    const swrDataMap: Record<string, RoomPricingApiResponse> = {};
    if (swrData && Array.isArray(swrData)) {
      swrData.forEach((result) => {
        if (result.data) {
          // Extract pricingDateId from the URL
          const match = result.url.match(/pricingDateId=([^&]+)/);
          if (match) {
            swrDataMap[match[1]] = result.data;
          }
        }
      });
    }

    if (purchaseDatesData) {
      purchaseDatesData.forEach((dateData) => {
        const dateKey = new Date(dateData.date).toISOString().split("T")[0];
        const data = swrDataMap[dateData.id];
      
      if (data) {
        const rooms: RoomPricingData[] = [];
        
        // Process room pricing data if available
        if (data.roomsPricing) {
          data.roomsPricing.forEach((roomPricing: RoomPricing) => {
            const room = data.rooms?.find(
              (r: RoomType) => r.id === roomPricing.roomId
            );

            if (room) {
              const ageTypePrices =
                roomPricing.ageTypePrices?.map((agePrice: AgeTypePrice) => {
                  const ageType = data.ageTypes?.find(
                    (at: AgeTypeFormData) => at.id === agePrice.ageTypeId
                  );
                  return {
                    ageTypeId: agePrice.ageTypeId || "",
                    ageTypeName:
                      ageType?.label || `Age Type ${agePrice.ageTypeId}`,
                    price: agePrice.price || 0,
                    position: agePrice.position || 1,
                  };
                }) || [];

              rooms.push({
                roomId: roomPricing.roomId,
                roomName: room.name || `Room ${roomPricing.roomId}`,
                basePrice: roomPricing.basePrice || 0,
                minimumPrice: roomPricing.minimumPrice || 0,
                ageTypePrices,
              });
              
              ageTypePrices.forEach((atp: { ageTypeId: string }) => {
                totalAgeTypes.add(atp.ageTypeId);
              });
            }
          });
        }
        
        allPurchaseDates[dateKey] = {
          date: dateKey,
          dateId: dateData.id,
          hasData: true,
          rooms,
          isLoaded: true,
        };
        
        loadedDates++;
        if (rooms.length > 0) {
          datesWithData++;
          totalRooms = Math.max(totalRooms, rooms.length);
        }
      } else {
        allPurchaseDates[dateKey] = {
          date: dateKey,
          dateId: dateData.id,
          hasData: dateData.hasData || false,
          rooms: [],
          isLoaded: !dateData.hasData,
          error: swrError?.message,
        };
        if (!dateData.hasData) {
          loadedDates++;
        }
      }
    });
    }

    const isLoading = !swrData && !swrError && swrKeys.length > 0;

    return {
      purchaseDates: allPurchaseDates,
      summary: {
        totalDates: purchaseDatesData?.length || 0,
        loadedDates,
        datesWithData,
        totalRooms,
        totalAgeTypes: totalAgeTypes.size,
      },
      isLoading,
      isPreloadComplete:
        loadedDates >= (purchaseDatesData?.filter((d) => d.hasData).length || 0),
      error: swrError?.message,
    };
  }, [swrData, swrError, purchaseDatesData, swrKeys]);

  // Log progress in development

  return processedData;
};

/**
 * Utility hook to get preloaded pricing for a specific date
 */
export const usePreloadedPricingForDate = (
  preloadedData: PreloadPurchasePricingState,
  targetDate: string | Date
): PreloadedDatePricing | null => {
  return useMemo(() => {
    const dateKey =
      typeof targetDate === "string"
        ? targetDate
        : targetDate.toISOString().split("T")[0];

    return preloadedData.purchaseDates[dateKey] || null;
  }, [preloadedData.purchaseDates, targetDate]);
};

/**
 * Utility function to get price for a specific age type, date, room and position
 * @param preloadedData - The preloaded pricing data from usePreloadPurchasePricing
 * @param targetDate - The date to get pricing for (ISO string or Date object)
 * @param roomId - The room ID to get pricing for
 * @param ageTypeId - The age type ID to get pricing for
 * @param position - The position of the age type (default: 1)
 * @returns The price for the specified combination, or null if not found
 */
export const getPriceForAgeType = (
  preloadedData: PreloadPurchasePricingState,
  targetDate: string | Date,
  roomId: string,
  ageTypeId: string,
  position: number = 1
): number | null => {
  const dateKey =
    typeof targetDate === "string"
      ? targetDate
      : targetDate.toISOString().split("T")[0];

  const datePricing = preloadedData.purchaseDates[dateKey];
  if (!datePricing || !datePricing.rooms) {
    return null;
  }

  const roomPricing = datePricing.rooms.find(room => room.roomId === roomId);
  if (!roomPricing) {
    return null;
  }

  const ageTypePrice = roomPricing.ageTypePrices.find(
    atp => atp.ageTypeId === ageTypeId && atp.position === position
  );

  return ageTypePrice ? ageTypePrice.price : null;
};

/**
 * Utility function to get all prices for a specific room and date
 * @param preloadedData - The preloaded pricing data from usePreloadPurchasePricing
 * @param targetDate - The date to get pricing for (ISO string or Date object)
 * @param roomId - The room ID to get pricing for
 * @returns The room pricing data including base price and all age type prices, or null if not found
 */
export const getRoomPricingForDate = (
  preloadedData: PreloadPurchasePricingState,
  targetDate: string | Date,
  roomId: string
): RoomPricingData | null => {
  const dateKey =
    typeof targetDate === "string"
      ? targetDate
      : targetDate.toISOString().split("T")[0];

  const datePricing = preloadedData.purchaseDates[dateKey];
  if (!datePricing || !datePricing.rooms) {
    return null;
  }

  return datePricing.rooms.find(room => room.roomId === roomId) || null;
};
