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
      accommodations: true,
      flights: true,
      transfers: true,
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

export const createReservationWithItems = async (data: {
  reservation: Prisma.ReservationCreateInput;
  tripAccommodationIds?: string[];
  tripFlightIds?: string[];
  tripTransferIds?: string[];
}) => {
  return db.$transaction(async (tx) => {
    // Create the reservation
    const reservation = await tx.reservation.create({
      data: data.reservation,
    });

    // Create reservation accommodations
    if (data.tripAccommodationIds && data.tripAccommodationIds.length > 0) {
      await tx.reservationAccommodation.createMany({
        data: data.tripAccommodationIds.map((tripAccommodationId) => ({
          reservationId: reservation.id,
          tripAccommodationId,
        })),
      });
    }

    // Create reservation flights
    if (data.tripFlightIds && data.tripFlightIds.length > 0) {
      await tx.reservationFlight.createMany({
        data: data.tripFlightIds.map((tripFlightId) => ({
          reservationId: reservation.id,
          tripFlightId,
        })),
      });
    }

    // Create reservation transfers
    if (data.tripTransferIds && data.tripTransferIds.length > 0) {
      await tx.reservationTransfer.createMany({
        data: data.tripTransferIds.map((tripTransferId) => ({
          reservationId: reservation.id,
          tripTransferId,
        })),
      });
    }

    // Return the complete reservation
    return tx.reservation.findUnique({
      where: { id: reservation.id },
      include: {
        trip: true,
        client: true,
        temporaryClient: true,
        accommodations: {
          include: {
            tripAccommodation: {
              include: {
                hosting: true,
                pricingPeriod: true,
              },
            },
          },
        },
        flights: {
          include: {
            tripFlight: {
              include: {
                flight: true,
              },
            },
          },
        },
        transfers: {
          include: {
            tripTransfer: {
              include: {
                autocar: true,
              },
            },
          },
        },
      },
    });
  });
};
