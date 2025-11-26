import { z } from "zod";
import { flightSearchSchema } from "./reservation/flightSearch";
import { hotelSearchSchema } from "./reservation/hotelSearch";
import { hotelSelectionSchema } from "./reservation/hotelSelection";
import { FlightSearchResult, FlightSeatPrice } from "./reservation/flightSearch";

export interface PassengerData {
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
}

export const passengerDataSchema = z.object({
  adults: z.number().min(1, "Au moins 1 adulte est requis"),
  childrens: z.number().min(0, "Le nombre d'enfants ne peut pas être négatif"),
  childrenAges: z.array(z.number().min(0).max(18, "L'âge maximum est 18 ans")),
  babies: z.number().min(0, "Le nombre de bébés ne peut pas être négatif"),
  babiesAges: z.array(z.number().min(0).max(24, "L'âge maximum est 24 mois")),
});

export const ExtendedTemporaryClientSchema = z.object({
  civility: z.string().optional(),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  birthDate: z.string().optional(),
  birthPlace: z.string().optional(),
  nationality: z.string().optional(),
  profession: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  info: z.string().optional(),
  company: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string().optional(),
  adults: z.number().min(1).optional(),
  childrens: z.number().min(0).optional(),
  childrenAges: z.array(z.number()).optional(),
  babies: z.number().min(0).optional(),
  babiesAges: z.array(z.number()).optional(),
});

export type ExtendedTemporaryClientData = z.infer<
  typeof ExtendedTemporaryClientSchema
>;

export const ReservationFormSchema = z.object({
  tripId: z.string().optional().nullable(),
  clientId: z.string().optional(),
  temporaryClient: z
    .object({
      firstName: z.string().min(1, "Le prénom est requis"),
      lastName: z.string().default(""),
      email: z.string().email("Email invalide").optional().or(z.literal("")),
      phone: z.string().optional(),
    })
    .default({ firstName: "", lastName: "", email: "", phone: "" }),
  flightSearchData: flightSearchSchema.optional(),
  hotelSearchData: hotelSearchSchema.optional(),
  hotelSelections: z.array(hotelSelectionSchema).optional(), // Pluriel + array pour multidestination
  passengerData: passengerDataSchema.optional(),
  status: z.enum(["REQUEST", "QUOTE"]).default("REQUEST"),
});

export type ReservationFormData = z.infer<typeof ReservationFormSchema>;

export const TemporaryClientSchema = z.object({
  firstName: z.string().min(1, "Prénom requis"),
  lastName: z.string().min(1, "Nom requis"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string().optional(),
});

export type TemporaryClientData = z.infer<typeof TemporaryClientSchema>;

export const ReservationStatus = {
  REQUEST: {
    label: "Devis",
    color: "#3B82F6",
    bgColor: "bg-blue-500",
    textColor: "text-blue-500",
    bgLight: "bg-blue-50",
  },
  QUOTE: {
    label: "Réservation",
    color: "#F59E0B",
    bgColor: "bg-amber-500",
    textColor: "text-amber-500",
    bgLight: "bg-amber-50",
  },
  BILLING: {
    label: "Facturation",
    color: "#10B981",
    bgColor: "bg-emerald-500",
    textColor: "text-emerald-500",
    bgLight: "bg-emerald-50",
  },
};

export type ReservationStatusType = keyof typeof ReservationStatus;

// Flight selection types for reservation
export interface SelectedFlightData {
  flightId: string;
  departureCity: string;
  departureLocation: string;
  departureDate: Date;
  departureTime: string;
  arrivalCity: string;
  arrivalLocation: string;
  arrivalDate: Date;
  arrivalTime: string;
  transportCompany: string;
  transportNumber?: string | null;
  availableSeats: number;
  prices: FlightSeatPrice[];
  direction: "aller" | "retour";
}

export interface SelectedFlightDataWithId extends SelectedFlightData {
  selectionId: string;
}

export const createSelectedFlightFromSearchResult = (
  flight: FlightSearchResult,
  direction: "aller" | "retour"
): SelectedFlightData => ({
  flightId: flight.id,
  departureCity: flight.departureCity,
  departureLocation: flight.departureLocation,
  departureDate: flight.departureDate,
  departureTime: flight.departureTime,
  arrivalCity: flight.arrivalCity,
  arrivalLocation: flight.arrivalLocation,
  arrivalDate: flight.arrivalDate,
  arrivalTime: flight.arrivalTime,
  transportCompany: flight.transportCompany,
  transportNumber: flight.transportNumber,
  availableSeats: flight.availableSeats,
  prices: flight.prices,
  direction,
});
