import { db } from "@/lib/database/db";
import { Prisma, ReservationStatus } from "@prisma/client";

/**
 * Generate unique key for passenger identification
 */
const getPassengerKey = (p: {
  clientId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}) => p.clientId || `${p.firstName}-${p.lastName}`;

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
    clientId?: string;
    firstName?: string;
    lastName?: string;
    age?: number;
    birthDate?: Date;
    civility?: string;
    isLinkedClient?: boolean;
  }>
) => {
  const existing = await db.reservationPassenger.findMany({
    where: { reservationId },
  });

  const existingByKey = new Map(existing.map((p) => [getPassengerKey(p), p]));
  const newPassengersKeys = new Set(passengers.map(getPassengerKey));

  // Delete removed passengers
  const toDelete = existing.filter((p) => !newPassengersKeys.has(getPassengerKey(p)));
  if (toDelete.length > 0) {
    await db.reservationPassenger.deleteMany({
      where: { id: { in: toDelete.map((p) => p.id) } },
    });
  }

  // Create new passengers
  const toCreate = passengers.filter((p) => !existingByKey.has(getPassengerKey(p)));
  if (toCreate.length > 0) {
    await db.reservationPassenger.createMany({
      data: toCreate.map((p) => ({
        reservationId,
        clientId: p.clientId,
        firstName: p.clientId ? undefined : p.firstName,
        lastName: p.clientId ? undefined : p.lastName,
        age: p.age,
        birthDate: p.birthDate,
        civility: p.civility,
        isLinkedClient: p.isLinkedClient,
      })),
    });
  }

  // Update existing passengers if changed
  for (const p of passengers) {
    const existingP = existingByKey.get(getPassengerKey(p));
    if (!existingP) continue;

    const hasChanges =
      existingP.age !== p.age ||
      existingP.birthDate?.getTime() !== p.birthDate?.getTime() ||
      existingP.civility !== p.civility ||
      existingP.isLinkedClient !== p.isLinkedClient;

    if (hasChanges) {
      await db.reservationPassenger.update({
        where: { id: existingP.id },
        data: {
          age: p.age,
          birthDate: p.birthDate,
          civility: p.civility,
          isLinkedClient: p.isLinkedClient,
        },
      });
    }
  }
};
