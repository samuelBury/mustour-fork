import { z } from "zod";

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

export const flightSchema = z
  .object({
    // Informations de départ
    departureCountry: z.string().optional(),
    departureCity: z.string().optional(),
    departureAirport: z.string().optional(),
    departureTerminal: z.string().optional(),
    departureDate: z.string().optional(),
    departureTime: z.string().optional(),
    departureGateTime: z.string().optional(),
    departureGatePlace: z.string().optional(),
    departureInformation: z.string().optional(),

    // Informations d'arrivée
    arrivalCountry: z.string().min(1, "Le pays d'arrivée est requis"),
    arrivalCity: z.string().min(1, "La ville d'arrivée est requise"),
    arrivalAirport: z.string().min(1, "L'aéroport d'arrivée est requis"),
    arrivalTerminal: z.string().optional(),
    arrivalDate: z.string().min(1, "La date d'arrivée est requise"),
    arrivalTime: z.string().min(1, "L'heure d'arrivée est requise"),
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

    // Classes de vol et options
    flightClasses: z
      .array(flightClassSchema)
      .min(1, "Au moins une classe de vol est requise"),
    flightOptions: z.array(flightOptionSchema).optional(),
  })
  .refine(
    (data) =>
      new Date(`${data.arrivalDate}T${data.arrivalTime}`) >
      new Date(`${data.departureDate}T${data.departureTime}`),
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

export type FlightFormData = z.infer<typeof flightSchema>;
export type FlightClassFormData = z.infer<typeof flightClassSchema>;
export type FlightOptionFormData = z.infer<typeof flightOptionSchema>;
