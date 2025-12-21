import { z } from "zod";
import { FlightSearchResult } from "@/types/reservation/flightSearch";

export type TripType = "ONE_WAY" | "RETURN_TRIP" | "MULTI_DESTINATION";

// Critères de recherche par leg
export interface LegSearchCriteria {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  seatClass: string;
  organizationId: string;
  direction: "aller" | "retour";
  departureAirport: string;
  arrivalAirport: string;
}

// État complet de la recherche multi-leg
export interface MultiLegSearchState {
  currentLegIndex: number;
  legResults: FlightSearchResult[][];
  isSearching: boolean;
  error: string | null;
  totalLegs: number;
}

export interface FlightLeg {
  departureDate: string;
  departureCity: string;
  departureAirport: string;
  arrivalCity: string;
  arrivalAirport: string;
}

export interface FlightSearchFormData {
  tripType: TripType;
  legs: FlightLeg[];
  returnDate: string;
  seatClass: string;
  directFlightsOnly: boolean;
  internalFlightsOnly: boolean;
}

export const flightLegSchema = z.object({
  departureDate: z.string().optional(),
  departureCity: z.string().optional(),
  departureAirport: z.string().optional(),
  arrivalCity: z.string().optional(),
  arrivalAirport: z.string().optional(),
});

export const flightSearchFormSchema = z.object({
  tripType: z.enum(["ONE_WAY", "RETURN_TRIP", "MULTI_DESTINATION"]),
  legs: z.array(flightLegSchema),
  returnDate: z.string().optional(),
  seatClass: z.string().default("economy"),
  directFlightsOnly: z.boolean().default(false),
  internalFlightsOnly: z.boolean().default(true),
});
