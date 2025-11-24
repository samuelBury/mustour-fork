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
