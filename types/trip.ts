import { z } from "zod";

// Enum for flight directions
export const FlightDirectionEnum = z.enum(["ALLER", "RETOUR"]);

// Enum for transfer directions
export const TransferDirectionEnum = z.enum(["ALLER", "RETOUR"]);

// Trip Schema
export const TripSchema = z
  .object({
    id: z.string().uuid().optional(),
    code: z.string(),
    name: z.string(),
    responsibleName: z.string().optional(),
    responsibleType: z.string().optional(),
    companyName: z.string().optional(),
    currency: z.string().default("EUR"),
    country: z.string().optional(),
    city: z.string().optional(),
    category: z.string().optional(),
    type: z.string().optional(),
    hostingType: z.string().optional(),
    hostingName: z.string().optional(),
    information: z.string().optional(),
    startDate: z.union([
      z.string({
        required_error: "La date de départ est requise",
      }),
      z.date({
        required_error: "La date de départ est requise",
      }),
    ]),
    endDate: z.union([
      z.string({
        required_error: "La date d'arrivée est requise",
      }),
      z.date({
        required_error: "La date d'arrivée est requise",
      }),
    ]),
  })
  .refine((data) => data.startDate < data.endDate, {
    path: ["endDate"],
    message: "La date d'arrivée doit être supérieure à la date de départ",
  });

// TripFlight Schema
export const TripFlightSchema = z.object({
  id: z.string().uuid().optional(),
  tripId: z.string().uuid(),
  flightId: z.string().uuid(),
  direction: FlightDirectionEnum.optional().default("ALLER"),
  createdAt: z.date().default(new Date()),
  updatedAt: z.date().default(new Date()),
});

// TripTransfer Schema
export const TripTransferSchema = z.object({
  id: z.string().uuid().optional(),
  tripId: z.string().uuid(),
  autocarId: z.string().uuid(),
  direction: TransferDirectionEnum.default("ALLER"),
  createdAt: z.date().default(new Date()),
  updatedAt: z.date().default(new Date()),
});

// TripAccommodation Schema
export const TripAccommodationSchema = z.object({
  id: z.string().uuid().optional(),
  tripId: z.string().uuid(),
  hostingId: z.string().uuid(),
  pricingPeriodId: z.string().uuid(),
  createdAt: z.date().default(new Date()),
  updatedAt: z.date().default(new Date()),
});

export const TripFormSchema = z.object({
  trip: TripSchema,
  flights: z.array(TripFlightSchema),
  transfers: z.array(TripTransferSchema),
  accommodations: z.array(TripAccommodationSchema),
});

export type TripFormData = z.infer<typeof TripFormSchema>;
export type TripSchemaData = z.infer<typeof TripSchema>;
export type TripFlightSchemaData = z.infer<typeof TripFlightSchema>;
export type TripTransferSchemaData = z.infer<typeof TripTransferSchema>;
export type TripAccommodationSchemaData = z.infer<
  typeof TripAccommodationSchema
>;

export type OrganigrammeSection =
  | "transport"
  | "transfert"
  | "hebergement"
  | "restaurations"
  | "activites"
  | "other";
export type Direction = "aller" | "retour";

export interface OrganigrammeItem {
  id: string;
  name: string;
  description: string;
  [key: string]: any;
}
