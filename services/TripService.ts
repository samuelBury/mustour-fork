import { TripRepository } from "@/repository/trip";
import { TripFormData, TripSchemaData } from "@/types/trip";
import formatTripData from "@/lib/trip/helpers";
export class TripService {
  async createTrip(data: TripFormData) {
    const tripRepository = new TripRepository();

    // Créer le voyage principal avec les champs du formulaire
    const trip = await tripRepository.createTrip(data.trip);

    return {
      trip,
      // Nous ne traitons pas encore les flights, transfers et accommodations
      flights: [],
      transfers: [],
      accommodations: [],
    };
  }

  async getAllTrips() {
    const tripRepository = new TripRepository();
    const trips = await tripRepository.findAllTrips();

    return trips.map((trip) =>
      formatTripData({ trip, flights: [], transfers: [], accommodations: [] })
    );
  }

  async getTripById(id: string) {
    const tripRepository = new TripRepository();
    const trip = await tripRepository.findTripById(id);

    if (!trip) {
      throw new Error(`Voyage avec l'ID ${id} non trouvé`);
    }

    return formatTripData({
      trip,
      flights: [],
      transfers: [],
      accommodations: [],
    });
  }

  async getTripsByPage(skip: number, take: number) {
    const tripRepository = new TripRepository();
    return tripRepository.findTripsByPage(skip, take);
  }

  async getTotalTripsCount() {
    const tripRepository = new TripRepository();
    return tripRepository.countTrips();
  }

  async searchTrips(query: string) {
    const tripRepository = new TripRepository();
    const trips = await tripRepository.searchTrips(query);

    return trips.map((trip) =>
      formatTripData({ trip, flights: [], transfers: [], accommodations: [] })
    );
  }

  async updateTrip(id: string, data: TripSchemaData) {
    const tripRepository = new TripRepository();

    // Mettre à jour le voyage principal avec les champs du formulaire
    const trip = await tripRepository.updateTrip(id, data);

    return {
      trip,
      // Nous ne traitons pas encore les flights, transfers et accommodations
      flights: [],
      transfers: [],
      accommodations: [],
    };
  }
}
