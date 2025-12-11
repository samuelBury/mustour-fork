import { db } from "@/lib/database/db";
import { ReservationStatus } from "@prisma/client";

export const getReservationById = async (
  id: string,
  organizationId: string
) => {
  return db.reservation.findFirst({
    where: { id, organizationId },
    include: {
      trip: true,
      client: true,
      temporaryClient: true,
      passengers: {
        include: {
          client: true,
        },
      },
    },
  });
};

export const getReservations = async (
  organizationId: string,
  filters?: {
    status?: ReservationStatus;
    tripId?: string;
    clientId?: string;
  }
) => {
  return db.reservation.findMany({
    where: {
      organizationId,
      ...filters,
    },
    include: {
      trip: true,
      client: true,
      temporaryClient: true,
      passengers: {
        include: {
          client: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};
