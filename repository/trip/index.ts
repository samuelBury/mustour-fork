import * as mutations from "./mutations";
import * as queries from "./queries";

export class TripRepository {
  // Redirection vers les mutations
  createTrip = mutations.createTrip;
  updateTrip = mutations.updateTrip;
  deleteTrip = mutations.deleteTrip;

  deleteTripFlights = mutations.deleteTripFlights;

  // Transferts

  deleteTripTransfers = mutations.deleteTripTransfers;

  // Hébergements

  deleteTripAccommodations = mutations.deleteTripAccommodations;

  addTemporaryProduct = mutations.addTemporaryProduct;
  removeTemporaryProduct = mutations.removeTemporaryProduct;

  // Redirection vers les queries
  findAllTrips = queries.findAllTrips;
  findTripById = queries.findTripById;
  findTripsByPage = queries.findTripsByPage;
  countTrips = queries.countTrips;
  searchTrips = queries.searchTrips;
  getTripFlights = queries.getTripFlights;
  getTripTransfers = queries.getTripTransfers;
  getTripAccommodations = queries.getTripAccommodations;
  getTemporaryProducts = queries.getTemporaryProducts;
}
