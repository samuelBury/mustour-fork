import { FlightSearchFormData } from "./flightSearch";

export interface ReservationFlightSearch extends FlightSearchFormData {
  savedAt: string;
}

export * from "./flightSearch";
export * from "./passengerSelection";
