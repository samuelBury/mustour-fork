import * as roomBookingMutations from "@/repository/reservation/roomBooking.mutations";
import * as roomBookingQueries from "@/repository/reservation/roomBooking.queries";
import {
  HotelSelectionData,
  HotelSelectionDataWithId,
} from "@/types/reservation/hotelSelection";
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
  selection: HotelSelectionDataWithId
) {
  const {
    combination,
    checkInDate,
    checkOutDate,
    hotelId,
    hotelTitle,
    selectionId,
  } = selection;

  console.log("selection", selection);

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
      selectionId, // NOUVEAU - pour tracker quelle sélection a créé ce booking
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

/**
 * Synchronize room bookings with current selections (diff logic)
 * Deletes bookings for removed selections and creates bookings for new selections
 */
export async function syncRoomBookings(
  reservationId: string,
  selections: HotelSelectionDataWithId[]
) {
  // Validate and ensure all selections have a selectionId
  const validatedSelections = selections.map((selection) => {
    if (!selection.selectionId) {
      console.warn(
        `Selection missing selectionId, generating new one for hotel: ${selection.hotelTitle}`
      );
      return {
        ...selection,
        selectionId: crypto.randomUUID(),
      };
    }
    return selection;
  });

  // 1. Get existing bookings grouped by selectionId
  const existingBookings =
    await roomBookingQueries.getRoomBookingsByReservation(reservationId);

  const existingSelectionIds = new Set(
    existingBookings
      .map((b) => b.selectionId)
      .filter((id): id is string => id !== null && id !== undefined)
  );

  const currentSelectionIds = new Set(
    validatedSelections.map((s) => s.selectionId)
  );

  // 2. DELETE: Selections that are no longer in the current list
  const toDelete = Array.from(existingSelectionIds).filter(
    (id) => !currentSelectionIds.has(id)
  );

  for (const selectionId of toDelete) {
    await roomBookingMutations.deleteRoomBookingsBySelectionId(
      reservationId,
      selectionId
    );
  }

  // 3. CREATE: New selections (those without bookingIds or not in existing)
  const toCreate = validatedSelections.filter(
    (s) =>
      !s.bookingIds ||
      s.bookingIds.length === 0 ||
      !existingSelectionIds.has(s.selectionId)
  );

  for (const selection of toCreate) {
    await createRoomBookingsFromSelection(reservationId, selection);
  }

  // Note: No UPDATE needed - selections are immutable
  // If user wants to change a selection, they delete and create a new one
}

/**
 * Load hotel selections from existing room bookings
 * Reconstructs HotelSelectionDataWithId from database bookings
 */
export async function loadHotelSelections(
  reservationId: string
): Promise<HotelSelectionDataWithId[]> {
  const bookings = await roomBookingQueries.getRoomBookingsByReservation(
    reservationId
  );

  // Group bookings by selectionId
  const selectionMap = new Map<string, HotelSelectionDataWithId>();

  for (const booking of bookings) {
    if (!booking.selectionId) continue;

    if (!selectionMap.has(booking.selectionId)) {
      // Reconstruct selection from the first booking of this selectionId
      const details = booking.details as any;

      selectionMap.set(booking.selectionId, {
        selectionId: booking.selectionId,
        hotelId: details.hotelId || "",
        hotelTitle: details.hotelTitle || "",
        checkInDate: booking.checkInDate.toISOString().split("T")[0],
        checkOutDate: booking.checkOutDate.toISOString().split("T")[0],
        combination: {
          efficiency: 0, // Not stored, use default
          totalPrice: booking.totalPrice,
          rooms: details.rooms || [],
          sourcePricingDates: [],
          nightlyBreakdown: details.nightlyBreakdown,
          totalNights: details.totalNights,
        },
        bookingIds: [],
      });
    }

    // Add bookingId to the list
    const selection = selectionMap.get(booking.selectionId)!;
    if (selection.bookingIds) {
      selection.bookingIds.push(booking.id);
    }
  }

  return Array.from(selectionMap.values());
}
