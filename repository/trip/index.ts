import { TripSchemaData } from "@/types/trip";
import { createTrip, updateTrip, deleteTrip } from "./mutations";
import {
  findAllTrips,
  findTripById,
  findTripsByPage,
  countTrips,
  searchTrips,
} from "./queries";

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
  findTripsByPage(skip: number, take: number) {
    return findTripsByPage(skip, take);
  }

  countTrips() {
    return countTrips();
  }

  searchTrips(query: string) {
    return searchTrips(query);
  }
}
