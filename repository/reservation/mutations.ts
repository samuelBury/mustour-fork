import { db } from "@/lib/database/db";
import { Prisma, ReservationStatus } from "@prisma/client";

export const createReservation = async (
  data: Prisma.ReservationCreateInput
) => {
  return db.reservation.create({
    data,
    include: {
      trip: true,
      client: true,
      temporaryClient: true,
    },
  });
};

export const createTemporaryClient = async (
  data: Prisma.TemporaryClientCreateInput
) => {
  return db.temporaryClient.create({ data });
};

export const updateReservationStatus = async (
  id: string,
  status: ReservationStatus,
  organizationId: string
) => {
  return db.reservation.update({
    where: {
      id,
      organizationId, // Ensure multi-tenancy
    },
    data: { status },
    include: {
      trip: true,
      client: true,
      temporaryClient: true,
    },
  });
};

export const updateReservation = async (
  id: string,
  organizationId: string,
  data: Prisma.ReservationUpdateInput
) => {
  return db.reservation.update({
    where: {
      id,
      organizationId,
    },
    data,
    include: {
      trip: true,
      client: true,
      temporaryClient: true,
    },
  });
};

export const deleteReservation = async (id: string, organizationId: string) => {
  return db.reservation.delete({
    where: {
      id,
      organizationId,
    },
  });
};

export const updateTemporaryClient = async (
  id: string,
  data: Prisma.TemporaryClientUpdateInput
) => {
  return db.temporaryClient.update({
    where: { id },
    data,
  });
};

export const syncReservationPassengers = async (
  reservationId: string,
  passengers: Array<{
    id?: string;
    clientId?: string;
    firstName?: string;
    lastName?: string;
    age?: number;
    birthDate?: Date;
    civility?: string;
    isLinkedClient?: boolean;
    departureDate?: Date;
    returnDate?: Date;
  }>
) => {
  const existing = await db.reservationPassenger.findMany({
    where: { reservationId },
  });

  const existingById = new Map(existing.map((p) => [p.id, p]));
  const newPassengerIds = new Set(
    passengers.filter((p) => p.id).map((p) => p.id)
  );

  // Delete passengers that are no longer in the list
  const toDelete = existing.filter((p) => !newPassengerIds.has(p.id));
  if (toDelete.length > 0) {
    await db.reservationPassenger.deleteMany({
      where: { id: { in: toDelete.map((p) => p.id) } },
    });
  }

  // Process each passenger
  for (const p of passengers) {
    if (p.id && existingById.has(p.id)) {
      // Update existing passenger (including firstName/lastName)
      await db.reservationPassenger.update({
        where: { id: p.id },
        data: {
          clientId: p.clientId,
          firstName: p.clientId ? null : p.firstName,
          lastName: p.clientId ? null : p.lastName,
          age: p.age,
          birthDate: p.birthDate,
          civility: p.civility,
          isLinkedClient: p.isLinkedClient,
          departureDate: p.departureDate,
          returnDate: p.returnDate,
        },
      });
    } else {
      // Create new passenger
      await db.reservationPassenger.create({
        data: {
          reservationId,
          clientId: p.clientId,
          firstName: p.clientId ? undefined : p.firstName,
          lastName: p.clientId ? undefined : p.lastName,
          age: p.age,
          birthDate: p.birthDate,
          civility: p.civility,
          isLinkedClient: p.isLinkedClient,
          departureDate: p.departureDate,
          returnDate: p.returnDate,
        },
      });
    }
  }
};
