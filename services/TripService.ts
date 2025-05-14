import { TripRepository } from "@/repository/trip";
import { TripFormData } from "@/types/trip";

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
    return tripRepository.findAllTrips();
  }

  async getTripById(id: string) {
    const tripRepository = new TripRepository();
    const trip = await tripRepository.findTripById(id);

    return {
      trip,
      flights: [],
      transfers: [],
      accommodations: [],
    };
  }
}
