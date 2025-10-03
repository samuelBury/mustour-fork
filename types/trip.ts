import {
  Hosting,
  Autocar,
  PricingPeriod,
  Trip,
  TripAccommodation,
  Flight,
  TripTransfer,
  TripFlight,
  TripAccommodationPartialPricing as PrismaTripAccommodationPartialPricing,
  Document,
} from "@prisma/client";
import { z } from "zod";
import { documentSchema } from "@/types";

const directionSchema = z.object({
  aller: z.boolean().optional(),
  retour: z.boolean().optional(),
});

export type DirectionSchema = z.infer<typeof directionSchema>;

// Trip Schema
export const TripSchema = z
  .object({
    id: z.string().uuid().optional(),
    code: z.string().optional().nullish(),
    name: z.string().min(1, "Le nom est requis"),
    responsibleName: z.string().optional().nullish(),
    responsibleType: z.string().optional().nullish(),
    companyName: z.string().optional().nullish(),
    currency: z.string().default("EUR"),
    country: z.string().optional().nullish(),
    city: z.string().optional().nullish(),
    category: z.string().optional().nullish(),
    type: z.string().optional().nullish(),
    hostingType: z.string().optional().nullish(),
    hostingName: z.string().optional().nullish(),
    information: z.string().optional().nullish(),
    photo: z.string().optional().nullish(),
    startDate: z.preprocess(
      (arg) => {
        // Gérer les valeurs vides
        if (arg === null || arg === undefined || arg === "") return undefined;
        // Si c'est déjà une Date, la retourner
        if (arg instanceof Date) return arg;
        // Si c'est une chaîne, la convertir en Date
        if (typeof arg === "string") {
          const date = new Date(arg);
          // Vérifier que la date est valide
          return isNaN(date.getTime()) ? undefined : date;
        }
        return arg;
      },
      z.date({ required_error: "La date de départ est requise" })
    ),
    endDate: z.preprocess(
      (arg) => {
        // Gérer les valeurs vides
        if (arg === null || arg === undefined || arg === "") return undefined;
        // Si c'est déjà une Date, la retourner
        if (arg instanceof Date) return arg;
        // Si c'est une chaîne, la convertir en Date
        if (typeof arg === "string") {
          const date = new Date(arg);
          // Vérifier que la date est valide
          return isNaN(date.getTime()) ? undefined : date;
        }
        return arg;
      },
      z.date({ required_error: "La date d'arrivée est requise" })
    ),
  })
  .refine((data) => data.startDate < data.endDate, {
    path: ["endDate"],
    message: "La date d'arrivée doit être supérieure à la date de départ",
  });

// TripFlight Schema
export const TripFlightSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  flightId: z.string().uuid().optional(),
  direction: directionSchema.optional(),
  order: z.number().default(0),
});

// TripTransfer Schema
export const TripTransferSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  autocarId: z.string().uuid().optional(),
  linkedFlightId: z.string().uuid().optional().nullable(),
  direction: directionSchema.default({ aller: true, retour: false }),
  order: z.number().default(0),
});

// TripAccommodation Schema
export const TripAccommodationSchema = z.object({
  id: z.string().uuid().optional(),
  dbId: z.string().uuid().optional(),
  tripId: z.string().uuid().optional(),
  hostingId: z.string().uuid().optional(),
  pricingPeriodId: z.string().optional().nullable(),
  order: z.number().default(0),
  partialPricings: z
    .array(
      z.object({
        id: z.string().optional(),
        tripAccommodationId: z.string().optional(),
        subPeriodId: z.string().optional(),
        isPartial: z.boolean().optional(),
      })
    )
    .optional(),
});

export const TripFormSchema = z.object({
  trip: TripSchema,
  flights: z.array(TripFlightSchema),
  transfers: z.array(TripTransferSchema),
  accommodations: z.array(TripAccommodationSchema),
  documents: z.array(documentSchema).optional(),
});

export type TripFormData = z.infer<typeof TripFormSchema>;
export type TripSchemaData = z.infer<typeof TripSchema>;
export type TripFlightSchemaData = z.infer<typeof TripFlightSchema>;
export type TripTransferSchemaData = z.infer<typeof TripTransferSchema>;
export type TripAccommodationSchemaData = z.infer<
  typeof TripAccommodationSchema
>;

export interface TripFormDataWithPhoto extends TripFormData {
  photoFile?: File | null;
  photoToRemove?: boolean;
  documentsToDelete?: string[];
}

export type OrganigrammeSection =
  | "transport"
  | "transfert"
  | "hebergement"
  | "restaurations"
  | "activites"
  | "other";
export type Direction = "aller" | "retour";

// Temporary Products Types
export type ProductType = "flight" | "autocar" | "hosting";

export interface TemporaryProduct {
  id: string;
  productType: ProductType;
  searchData: Record<string, string | number | boolean>;
  direction?: "aller" | "retour";
  order: number;
  createdAt: string;
}

export interface TemporaryProductsCollection {
  flights: TemporaryProduct[];
  transfers: TemporaryProduct[];
  accommodations: TemporaryProduct[];
}

export interface OrganigrammeItem {
  direction?: DirectionSchema;
  id?: string;
  dbId?: string;
  tripId?: string;
  order?: number;
  hostingId?: string;
  pricingPeriodId?: string;
  flightId?: string;
  autocarId?: string;
  accommodationId?: string;
  restaurantId?: string;
  activityId?: string;
  otherId?: string;
  linkedFlightId?: string;
  linkedTransfers?: OrganigrammeItem[];
  linkedTransfersCount?: number;
  section?: OrganigrammeSection;
  type?:
    | "ALLER"
    | "RETOUR"
    | "TRANSFERT ALLER"
    | "TRANSFERT RETOUR"
    | "HEBERGEMENT"
    | "RESTAURATION"
    | "ACTIVITE"
    | "OTHER";
  partialPricings?: TripAccommodationPartialPricing[];
  isTemporary?: boolean;
  temporaryData?: Record<string, string | number | boolean>;

  [key: string]:
    | string
    | number
    | undefined
    | Date
    | boolean
    | DirectionSchema
    | TripAccommodationPartialPricing[]
    | OrganigrammeItem[]
    | Record<string, string | number | boolean>;
}

export type TripAccommodationPartialPricing =
  PrismaTripAccommodationPartialPricing;

export type TripWithAllRelations = Trip & {
  flights: (TripFlight & {
    flight: Flight;
  })[];
  transfers: (TripTransfer & {
    autocar: Autocar;
  })[];
  accommodations: (TripAccommodation & {
    hosting: Hosting;
    pricingPeriod: PricingPeriod | null;
    partialPricings?: TripAccommodationPartialPricing[];
  })[];
  documents?: Document[];
};
