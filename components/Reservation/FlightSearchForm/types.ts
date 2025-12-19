import { z } from "zod";

export type TripType = "ONE_WAY" | "RETURN_TRIP" | "MULTI_DESTINATION";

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
