import * as roomBookingMutations from "@/repository/reservation/roomBooking.mutations";
import * as roomBookingQueries from "@/repository/reservation/roomBooking.queries";
import { HotelSelectionData } from "@/types/reservation/hotelSelection";
import { RoomInCombination } from "@/types/reservation/hotelSearch";

/**
 * Group rooms by room type ID
 */
function groupRoomsByType(rooms: RoomInCombination[]) {
  const groups: Record<string, RoomInCombination[]> = {};

  for (const room of rooms) {
    if (!groups[room.roomId]) {
      groups[room.roomId] = [];
    }
    groups[room.roomId].push(room);
  }

  return groups;
}

/**
 * Calculate number of nights between two dates
 */
function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = end.getTime() - start.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Extract pricing period ID from combination
 * Uses the first pricingDate's periodId if available
 */
function extractPeriodId(
  combination: HotelSelectionData["combination"]
): string | undefined {
  // Try to extract from nightlyBreakdown if it exists
  if (combination.nightlyBreakdown && combination.nightlyBreakdown.length > 0) {
    // This would need to be enhanced based on how periodId is stored
    // For now, return undefined as we don't have direct access
    return undefined;
  }
  return undefined;
}

/**
 * Calculate total price for a specific room across all nights
 */
function calculateRoomTotalPrice(
  combination: HotelSelectionData["combination"],
  roomId: string
): number {
  if (!combination.nightlyBreakdown) {
    return 0;
  }

  return combination.nightlyBreakdown.reduce((total, night) => {
    const roomNight = night.roomDetails?.find((rd) => rd.roomId === roomId);
    return total + (roomNight?.roomPrice || 0);
  }, 0);
}

/**
 * Create room bookings from user's hotel selection
 * Groups identical rooms and creates booking records
 */
export async function createRoomBookingsFromSelection(
  reservationId: string,
  selection: HotelSelectionData
) {
  const { combination, checkInDate, checkOutDate, hotelId, hotelTitle } =
    selection;

  // Group rooms by type
  const roomGroups = groupRoomsByType(combination.rooms);
  const totalNights = calculateNights(checkInDate, checkOutDate);

  const bookingsData = [];

  for (const [roomTypeId, rooms] of Object.entries(roomGroups)) {
    // Calculate total price for all rooms of this type
    const totalRoomPrice = calculateRoomTotalPrice(combination, roomTypeId);

    bookingsData.push({
      reservationId,
      roomTypeId,
      quantity: rooms.length,
      checkInDate: new Date(checkInDate),
      checkOutDate: new Date(checkOutDate),
      pricingPeriodId: extractPeriodId(combination),
      totalPrice: totalRoomPrice,
      pricePerNight: totalNights > 0 ? totalRoomPrice / totalNights : 0,
      details: {
        hotelId,
        hotelTitle,
        rooms: rooms.map((r) => ({
          roomId: r.roomId,
          roomName: r.roomName,
          capacity: r.capacity,
          sourcePricingDateId: r.sourcePricingDateId,
          sourcePurchaseDate: r.sourcePurchaseDate,
          prices: r.prices,
        })),
        nightlyBreakdown: combination.nightlyBreakdown,
        totalNights: combination.totalNights,
      },
    });
  }

  return roomBookingMutations.createManyRoomBookings(bookingsData);
}

/**
 * Calculate available rooms for a given room type and date range
 * Takes into account existing bookings
 */
export async function getAvailableRooms(
  roomTypeId: string,
  checkInDate: Date,
  checkOutDate: Date,
  totalAvailability: number
): Promise<number> {
  const booked = await roomBookingQueries.getBookedRoomsCount(
    roomTypeId,
    checkInDate,
    checkOutDate
  );

  return Math.max(0, totalAvailability - booked);
}

/**
 * Get all room bookings for a reservation
 */
export async function getRoomBookingsByReservation(reservationId: string) {
  return roomBookingQueries.getRoomBookingsByReservation(reservationId);
}

/**
 * Delete all room bookings for a reservation
 */
export async function deleteRoomBookingsByReservation(reservationId: string) {
  return roomBookingMutations.deleteRoomBookingsByReservation(reservationId);
}
