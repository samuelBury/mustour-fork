import * as reservationQueries from "@/repository/reservation/queries";
import * as reservationMutations from "@/repository/reservation/mutations";
import { searchClients } from "@/repository/client/queries";
import {
  searchActiveTrips,
  getTripByIdWithDetails,
} from "@/repository/trip/queries";
import { Prisma, ReservationStatus } from "@prisma/client";
import { ReservationFormData, Passenger } from "@/types/reservation";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";

/**
 * Transform passenger data for database storage
 */
const transformPassengerForDB = (p: Passenger) => ({
  id: p.id,
  clientId: p.linkedClientId || undefined,
  firstName: p.linkedClientId ? undefined : p.firstName,
  lastName: p.linkedClientId ? undefined : p.lastName,
  age: p.age,
  birthDate:
    p.linkedClientId || !p.birthDate ? undefined : new Date(p.birthDate),
  isLinkedClient: p.isLinkedClient,
  departureDate: p.departureDate ? new Date(p.departureDate) : undefined,
  returnDate: p.returnDate ? new Date(p.returnDate) : undefined,
});

export const reservationService = {
  async createReservation(data: {
    tripId?: string;
    clientId?: string;
    temporaryClient?: {
      firstName: string;
      lastName: string;
      email?: string;
      phone?: string;
    };
    flightSearchData?: Partial<FlightSearchFormData>;
    hotelSearchData?: Partial<HotelSearchFormData>;
    passengers?: Passenger[];
    status?: "REQUEST" | "QUOTE";
    organizationId: string;
  }) {
    // Verify that the trip exists and is active
    const trip = await (data.tripId
      ? getTripByIdWithDetails(data.tripId, data.organizationId)
      : null);

    const now = new Date();
    if (trip && trip.endDate < now) {
      throw new Error("Ce voyage est expiré");
    }

    // Create temporary client if needed
    let temporaryClientId: string | undefined;
    if (!data.clientId && data.temporaryClient) {
      const tempClient = await reservationMutations.createTemporaryClient({
        firstName: data.temporaryClient.firstName,
        lastName: data.temporaryClient.lastName,
        email: data.temporaryClient.email,
        phone: data.temporaryClient.phone,
      });
      temporaryClientId = tempClient.id;
    }

    if (!data.clientId && !temporaryClientId) {
      throw new Error("Un client doit être sélectionné ou créé");
    }

    // Prepare reservation data
    const reservationData: Prisma.ReservationCreateInput = {
      trip: data.tripId ? { connect: { id: data.tripId } } : undefined,
      organization: { connect: { id: data.organizationId } },
      currency: trip?.currency || "EUR",
      status:
        data.status === "QUOTE"
          ? ReservationStatus.QUOTE
          : ReservationStatus.REQUEST,
      flightSearchData: data.flightSearchData
        ? (data.flightSearchData as unknown as Prisma.InputJsonValue)
        : undefined,
      hotelSearchData: data.hotelSearchData
        ? (data.hotelSearchData as unknown as Prisma.InputJsonValue)
        : undefined,
    };

    if (data.clientId) {
      reservationData.client = { connect: { id: data.clientId } };
    }
    if (temporaryClientId) {
      reservationData.temporaryClient = { connect: { id: temporaryClientId } };
    }

    // Create reservation without automatic trip items
    const reservation = await reservationMutations.createReservation(
      reservationData
    );

    // Sync passengers to ReservationPassenger table
    if (data.passengers && data.passengers.length > 0) {
      await reservationMutations.syncReservationPassengers(
        reservation.id,
        data.passengers.map(transformPassengerForDB)
      );
    }

    return reservation;
  },

  async searchClients(organizationId: string, search: string) {
    return searchClients(organizationId, search);
  },

  async searchTrips(organizationId: string, search: string) {
    return searchActiveTrips(organizationId, search);
  },

  async getLatestTrips(organizationId: string) {
    return searchActiveTrips(organizationId, undefined, {
      orderBy: "createdAt",
      orderDirection: "desc",
      limit: 10,
    });
  },

  async getReservations(
    organizationId: string,
    filters?: {
      status?: ReservationStatus;
      tripId?: string | null;
      clientId?: string;
    }
  ) {
    return reservationQueries.getReservations(organizationId, filters);
  },

  async getReservationById(id: string, organizationId: string) {
    const reservation = await reservationQueries.getReservationById(
      id,
      organizationId
    );
    if (!reservation) {
      throw new Error("Réservation introuvable");
    }
    return reservation;
  },

  async updateReservationStatus(
    id: string,
    status: ReservationStatus,
    organizationId: string
  ) {
    return reservationMutations.updateReservationStatus(
      id,
      status,
      organizationId
    );
  },

  async deleteReservation(id: string, organizationId: string) {
    return reservationMutations.deleteReservation(id, organizationId);
  },

  async updateReservation(
    id: string,
    data: ReservationFormData & {
      organizationId: string;
      tripId?: string | null;
    }
  ) {
    // Verify that the trip exists and is active
    const trip = data.tripId
      ? await getTripByIdWithDetails(data.tripId, data.organizationId)
      : undefined;

    // Get existing reservation
    const existingReservation = await reservationQueries.getReservationById(
      id,
      data.organizationId
    );
    if (!existingReservation) {
      throw new Error("Réservation introuvable");
    }

    // Handle temporary client update/creation
    let temporaryClientId: string | undefined =
      existingReservation.temporaryClientId || undefined;

    if (!data.clientId && data.temporaryClient) {
      if (existingReservation.temporaryClientId) {
        // Update existing temporary client
        await reservationMutations.updateTemporaryClient(
          existingReservation.temporaryClientId,
          {
            firstName: data.temporaryClient.firstName,
            lastName: data.temporaryClient.lastName,
            email: data.temporaryClient.email,
            phone: data.temporaryClient.phone,
          }
        );
      } else {
        // Create new temporary client
        const tempClient = await reservationMutations.createTemporaryClient({
          firstName: data.temporaryClient.firstName,
          lastName: data.temporaryClient.lastName,
          email: data.temporaryClient.email,
          phone: data.temporaryClient.phone,
        });
        temporaryClientId = tempClient.id;
      }
    }

    const updateData: Prisma.ReservationUpdateInput = {
      trip: data.tripId ? { connect: { id: data.tripId } } : undefined,
      currency: trip?.currency || "EUR",
      flightSearchData: data.flightSearchData
        ? (data.flightSearchData as unknown as Prisma.InputJsonValue)
        : undefined,
      hotelSearchData: data.hotelSearchData
        ? (data.hotelSearchData as unknown as Prisma.InputJsonValue)
        : undefined,
      status:
        data.status === "QUOTE"
          ? ReservationStatus.QUOTE
          : ReservationStatus.REQUEST,
    };

    if (data.clientId) {
      updateData.client = { connect: { id: data.clientId } };
      updateData.temporaryClient = { disconnect: true };
    } else if (temporaryClientId) {
      updateData.temporaryClient = { connect: { id: temporaryClientId } };
      updateData.client = { disconnect: true };
    }

    const reservation = await reservationMutations.updateReservation(
      id,
      data.organizationId,
      updateData
    );

    // Sync passengers to ReservationPassenger table
    if (data.passengers) {
      await reservationMutations.syncReservationPassengers(
        id,
        data.passengers.map(transformPassengerForDB)
      );
    }

    return reservation;
  },
};
