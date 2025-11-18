import { db } from "@/lib/database/db";

/**
 * Get all room bookings for a specific reservation
 */
export async function getRoomBookingsByReservation(reservationId: string) {
  return db.reservationRoomBooking.findMany({
    where: { reservationId },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          capacity: true,
          type: true,
        },
      },
      pricingPeriod: {
        select: {
          id: true,
          name: true,
          startDate: true,
          endDate: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

/**
 * Get the total number of booked rooms for a specific room type and date range
 * This is used to calculate availability
 */
export async function getBookedRoomsCount(
  roomTypeId: string,
  checkInDate: Date,
  checkOutDate: Date
): Promise<number> {
  const result = await db.reservationRoomBooking.aggregate({
    where: {
      roomTypeId,
      // Find bookings that overlap with the requested dates
      OR: [
        // Booking starts during the requested period
        {
          checkInDate: {
            gte: checkInDate,
            lt: checkOutDate,
          },
        },
        // Booking ends during the requested period
        {
          checkOutDate: {
            gt: checkInDate,
            lte: checkOutDate,
          },
        },
        // Booking completely encompasses the requested period
        {
          AND: [
            { checkInDate: { lte: checkInDate } },
            { checkOutDate: { gte: checkOutDate } },
          ],
        },
      ],
    },
    _sum: {
      quantity: true,
    },
  });

  return result._sum.quantity || 0;
}

/**
 * Get a specific room booking by ID
 */
export async function getRoomBookingById(id: string) {
  return db.reservationRoomBooking.findUnique({
    where: { id },
    include: {
      reservation: true,
      roomType: true,
      pricingPeriod: true,
    },
  });
}

/**
 * Get all room bookings for a specific selection
 */
export async function getRoomBookingsBySelectionId(
  reservationId: string,
  selectionId: string
) {
  return db.reservationRoomBooking.findMany({
    where: {
      reservationId,
      selectionId,
    },
    include: {
      roomType: {
        select: {
          id: true,
          name: true,
          capacity: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}
