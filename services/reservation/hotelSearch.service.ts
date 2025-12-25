/**
 * Hotel Search Service
 *
 * Searches for available hotels with rooms and pricing.
 * Uses FIFO logic to find the first available lot (pricingDate) for each room.
 */

import { hotelSearchQueries } from "@/repository/hotel-search/queries";
import {
  HotelSearchParams,
  HotelWithRooms,
} from "@/types/hotelSearch";
import { getHotelRooms } from "./hotelSearch/roomExtractor";

/**
 * Searches for available hotels with their rooms and prices.
 *
 * For each room, finds the first available lot (pricingDate) using FIFO.
 * If no lot is available, falls back to period data.
 */
export async function searchHotels(
  params: HotelSearchParams
): Promise<HotelWithRooms[]> {
  const hotels = await hotelSearchQueries.getHotelsWithPeriods(params);
  const checkIn = new Date(params.checkInDate);
  const checkOut = new Date(params.checkOutDate);

  const results: HotelWithRooms[] = [];

  for (const hotel of hotels) {
    const rooms = getHotelRooms(hotel, checkIn, checkOut);

    if (rooms.length > 0) {
      results.push({
        id: hotel.id,
        title: hotel.title,
        address: hotel.address ?? undefined,
        city: hotel.city ?? undefined,
        country: hotel.country ?? undefined,
        stars: hotel.stars ?? undefined,
        photo: hotel.photo ?? undefined,
        rooms,
      });
    }
  }

  return results;
}
