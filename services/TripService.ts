import { TripRepository } from "@/repository/trip";
import {
  TripAccommodationSchemaData,
  TripFlightSchemaData,
  TripFormData,
  TripTransferSchemaData,
} from "@/types/trip";
import formatTripData from "@/lib/trip/helpers";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export class TripService {
  private repository: TripRepository;

  constructor() {
    this.repository = new TripRepository();
  }

  async createTrip(data: TripFormData) {
    const user = await getCurrentUser();

    if (!user || !user.organizationId) {
      throw new Error("User not found");
    }
    // Utiliser une transaction pour créer tout en une seule opération atomique
    return await db.$transaction(async (tx) => {
      // Créer le voyage principal via le repository
      const trip = await this.repository.createTrip({
        data: {
          ...data.trip,
          startDate: new Date(data.trip.startDate),
          endDate: new Date(data.trip.endDate),
        },
        tx,
        organizationId: user.organizationId,
        flights: data.flights,
        transfers: data.transfers,
        accommodations: data.accommodations,
      });

      return trip;
    });
  }

  async getAllTrips() {
    const trips = await this.repository.findAllTrips();

    return trips.map((trip) =>
      formatTripData({
        trip,
      })
    );
  }

  async getTripById(id: string) {
    const trip = await this.repository.findTripById(id);

    if (!trip) {
      throw new Error(`Voyage avec l'ID ${id} non trouvé`);
    }

    return formatTripData({
      trip,
      flights: trip.flights,
      transfers: trip.transfers,
      accommodations: trip.accommodations,
    });
  }

  async getTripsByPage(skip: number, take: number) {
    return this.repository.findTripsByPage(skip, take);
  }

  async getTotalTripsCount() {
    return this.repository.countTrips();
  }

  async searchTrips(query: string) {
    const trips = await this.repository.searchTrips(query);

    return trips.map((trip) =>
      formatTripData({ trip, flights: [], transfers: [], accommodations: [] })
    );
  }

  async updateTrip(id: string, data: TripFormData) {
    // Utiliser une transaction pour mettre à jour tout en une seule opération atomique
    return await db.$transaction(async (tx) => {
      // Récupérer le voyage existant avec ses relations
      const existingTrip = await this.repository.findTripById(id);

      if (!existingTrip) {
        throw new Error(`Voyage avec l'ID ${id} non trouvé`);
      }

      // Mettre à jour le voyage principal via le repository
      const updatedTrip = await this.repository.updateTrip(
        id,
        {
          ...data.trip,
          startDate: new Date(data.trip.startDate),
          endDate: new Date(data.trip.endDate),
        },
        tx,
        data.flights,
        data.transfers,
        data.accommodations
      );

      return updatedTrip;
    });
  }
}

// Wrap avec le gestionnaire d'erreurs
export const tripService = new TripService();
