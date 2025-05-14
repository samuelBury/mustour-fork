import { TripSchemaData } from "@/types/trip";
import { createTrip, updateTrip, deleteTrip } from "./mutations";
import { findAllTrips, findTripById } from "./queries";

export class TripRepository {
  createTrip(data: TripSchemaData) {
    return createTrip(data);
  }

  findAllTrips() {
    return findAllTrips();
  }

  findTripById(id: string) {
    return findTripById(id);
  }

  updateTrip(id: string, data: Partial<TripSchemaData>) {
    return updateTrip(id, data);
  }

  deleteTrip(id: string) {
    return deleteTrip(id);
  }
}
