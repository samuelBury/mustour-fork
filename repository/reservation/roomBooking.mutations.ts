import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";

/**
 * Create a single room booking
 */
export async function createRoomBooking(
  data: Prisma.ReservationRoomBookingCreateInput
) {
  return db.reservationRoomBooking.create({ data });
}

/**
 * Create multiple room bookings at once
 */
export async function createManyRoomBookings(
  data: Prisma.ReservationRoomBookingCreateManyInput[]
) {
  return db.reservationRoomBooking.createMany({
    data,
    skipDuplicates: true,
  });
}

/**
 * Delete all room bookings for a specific reservation
 */
export async function deleteRoomBookingsByReservation(reservationId: string) {
  return db.reservationRoomBooking.deleteMany({
    where: { reservationId },
  });
}

/**
 * Delete a specific room booking by ID
 */
export async function deleteRoomBooking(id: string) {
  return db.reservationRoomBooking.delete({
    where: { id },
  });
}

/**
 * Delete all room bookings for a specific selection
 */
export async function deleteRoomBookingsBySelectionId(
  reservationId: string,
  selectionId: string
) {
  return db.reservationRoomBooking.deleteMany({
    where: {
      reservationId,
      selectionId,
    },
  });
}
