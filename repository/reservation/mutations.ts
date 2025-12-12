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
    clientId?: string;
    firstName?: string;
    lastName?: string;
    age?: number;
    civility?: string;
    isLinkedClient?: boolean;
  }>
) => {
  // Récupérer les passagers existants
  const existing = await db.reservationPassenger.findMany({
    where: { reservationId },
  });

  // Identifier par clientId (pour linked) ou par firstName+lastName (pour temporaires)
  const existingByKey = new Map(
    existing.map((p) => [
      p.clientId || `${p.firstName}-${p.lastName}`,
      p,
    ])
  );

  const newPassengersKeys = new Set(
    passengers.map((p) => p.clientId || `${p.firstName}-${p.lastName}`)
  );

  // Supprimer ceux qui ne sont plus dans la liste
  const toDelete = existing.filter(
    (p) => !newPassengersKeys.has(p.clientId || `${p.firstName}-${p.lastName}`)
  );
  if (toDelete.length > 0) {
    await db.reservationPassenger.deleteMany({
      where: { id: { in: toDelete.map((p) => p.id) } },
    });
  }

  // Ajouter les nouveaux
  const toCreate = passengers.filter(
    (p) => !existingByKey.has(p.clientId || `${p.firstName}-${p.lastName}`)
  );
  if (toCreate.length > 0) {
    await db.reservationPassenger.createMany({
      data: toCreate.map((p) => ({
        reservationId,
        clientId: p.clientId,
        firstName: p.clientId ? undefined : p.firstName,
        lastName: p.clientId ? undefined : p.lastName,
        age: p.age,
        civility: p.civility,
        isLinkedClient: p.isLinkedClient,
      })),
    });
  }

  // Mettre à jour les existants si nécessaire (age, civility, isLinkedClient)
  for (const p of passengers) {
    const key = p.clientId || `${p.firstName}-${p.lastName}`;
    const existingP = existingByKey.get(key);
    if (existingP && (existingP.age !== p.age || existingP.civility !== p.civility || existingP.isLinkedClient !== p.isLinkedClient)) {
      await db.reservationPassenger.update({
        where: { id: existingP.id },
        data: { age: p.age, civility: p.civility, isLinkedClient: p.isLinkedClient },
      });
    }
  }
};
