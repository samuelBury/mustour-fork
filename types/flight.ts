import { z } from "zod";
import { documentSchema } from "./index";

export const flightClassSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  name: z.string().min(1, "Le nom de la classe est requis"),
  availableSeats: z.coerce
    .number({
      invalid_type_error: "Les 'sièges disponibles' doit être un nombre",
    })
    .min(1, "Le nombre de sièges doit être au moins 1"),
  price: z.coerce.number().min(0, "Le prix ne peut pas être négatif"),
  baggageWeight: z.coerce
    .number()
    .min(0, "Le poids des bagages ne peut pas être négatif"),
});

export const flightOptionSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  type: z.string().min(1, "Le type d'option est requis"),
  details: z.string().optional(),
});

// Schéma pour les sièges attribués à une agence
export const flightAgencySeatSchema = z.object({
  id: z.string().optional(),
  flightClassId: z.string().min(1, "La classe de vol est requise"),
  flightClassName: z.string().optional(),
  seatCount: z.coerce
    .number({
      invalid_type_error: "Le nombre de sièges doit être un nombre",
    })
    .min(1, "Au moins un siège doit être attribué"),
  basePrice: z.coerce
    .number({
      invalid_type_error: "Le prix de base doit être un nombre",
    })
    .min(0, "Le prix ne peut pas être négatif"),
  airportTax: z.coerce
    .number({
      invalid_type_error: "La taxe d'aéroport doit être un nombre",
    })
    .min(0, "La taxe ne peut pas être négative"),
});

// Schéma pour les clients d'un vol
export const flightClientSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string().optional(),
  seatClass: z.string().min(1, "La classe de siège est requise"),
});

// Schéma pour les agences attribuées à un vol
export const flightAgencySchema = z.object({
  id: z.string().optional(),
  agencyName: z.string().min(1, "Le nom de l'agence est requis"),
  responsibleName: z.string().optional(),
  responsibleRole: z.string().optional(),
  totalSeats: z.coerce
    .number({
      invalid_type_error: "Le nombre total de sièges doit être un nombre",
    })
    .min(1, "Au moins un siège doit être attribué"),
  hasAccess: z.boolean().default(false),
  notes: z.string().optional(),
  flightAgencySeats: z
    .array(flightAgencySeatSchema)
    .min(1, "Au moins une classe de vol doit être attribuée"),
  flightClients: z.array(flightClientSchema).optional().default([]),
});

export const flightRaw = z.object({
  // Informations de départ
  id: z.string().optional(),
  departureCountry: z.string().optional(),
  departureCity: z.string().optional(),
  departureAirport: z.string().optional(),
  departureTerminal: z.string().optional(),
  departureDate: z.string().optional(),
  departureTime: z
    .string({
      required_error: "L'heure de départ est requise",
    })
    .min(1, "L'heure de départ est requise"),
  departureGateTime: z.string().optional(),
  departureGatePlace: z.string().optional(),
  departureInformation: z.string().optional(),

  // Informations d'arrivée
  arrivalCountry: z
    .string({
      required_error: "Le pays d'arrivée est requis",
    })
    .min(1, "Le pays d'arrivée est requis"),
  arrivalCity: z
    .string({
      required_error: "La ville d'arrivée est requise",
    })
    .min(1, "La ville d'arrivée est requise"),
  arrivalAirport: z
    .string({
      required_error: "L'aéroport d'arrivée est requis",
    })
    .min(1, "L'aéroport d'arrivée est requis"),
  arrivalTerminal: z.string().optional(),
  arrivalDate: z
    .string({
      required_error: "La date d'arrivée est requise",
    })
    .min(1, "La date d'arrivée est requise"),
  arrivalTime: z
    .string({
      required_error: "L'heure d'arrivée est requise",
    })
    .min(1, "L'heure d'arrivée est requise"),
  arrivalGMT: z.string().optional(),
  arrivalLandingTime: z.string().optional(),
  arrivalInformation: z.string().optional(),

  // Informations générales
  flightNumber: z.string().optional(),
  airline: z.string().optional(),
  aircraftType: z.string().optional(),
  totalSeats: z.coerce
    .number()
    .min(1, "Le nombre total de sièges doit être au moins 1"),

  // Documents et pièces jointes
  documents: z.array(documentSchema).optional().default([]),

  // Classes de vol et options
  flightClasses: z
    .array(flightClassSchema)
    .min(1, "Au moins une classe de vol est requise"),
  flightOptions: z.array(flightOptionSchema).optional(),

  // Agences de voyage
  flightAgencies: z.array(flightAgencySchema).optional(),
});

export const flightSchema = flightRaw
  .refine(
    (data) => {
      const arrivalDate = new Date(
        `${data.arrivalDate}${data.arrivalTime ? `T${data.arrivalTime}` : ""}`
      );
      const departureDate = new Date(
        `${data.departureDate}${
          data.departureTime ? `T${data.departureTime}` : ""
        }`
      );
      return arrivalDate > departureDate;
    },
    {
      message:
        "La date et l'heure d'arrivée doivent être postérieures à la date et l'heure de départ",
      path: ["arrivalDate"],
    }
  )
  .refine(
    (data) => {
      const totalAvailableSeats = data.flightClasses.reduce(
        (sum, flightClass) => sum + (flightClass.availableSeats || 0),
        0
      );
      return data.totalSeats >= totalAvailableSeats;
    },
    {
      message:
        "Le nombre total de sièges ne peut pas être inférieur à la somme des sièges disponibles dans toutes les classes",
      path: ["totalSeats"],
    }
  );

export const flightFormExtendedSchema = flightRaw.extend({
  totalAllocatedSeats: z.number().optional(),
});

export type FlightRawData = z.infer<typeof flightFormExtendedSchema>;
export type FlightFormData = z.infer<typeof flightSchema>;
export type FlightClassFormData = z.infer<typeof flightClassSchema>;
export type FlightOptionFormData = z.infer<typeof flightOptionSchema>;
export type FlightAgencyFormData = z.infer<typeof flightAgencySchema>;
export type FlightAgencySeatFormData = z.infer<typeof flightAgencySeatSchema>;
export type FlightClientFormData = z.infer<typeof flightClientSchema>;
