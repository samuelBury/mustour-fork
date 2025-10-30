import { z } from "zod";
import { documentSchema } from "./index";
import {
  seatPurchaseItemSchema,
  clientTypeSchema,
  seatClassSchema,
  seatCategorySchema,
} from "./seatPurchase";

export const autocarClassSchema = z.object({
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

export const autocarOptionSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  type: z.string().min(1, "Le type d'option est requis"),
  details: z.string().optional(),
});

// Schéma pour les escales de vol
export const autocarStopoverSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  departureCountry: z.string().min(1, "Le pays de départ est requis"),
  departureCity: z.string().min(1, "La ville de départ est requise"),
  departureLocation: z.string().min(1, "L'aéroport de départ est requis"),
  departureLocationIATA: z.string().optional(),
  departureTerminal: z.string().optional(),
  departureDate: z.string().min(1, "La date de départ est requise"),
  departureTime: z.string().min(1, "L'heure de départ est requise"),
  departureInformation: z.string().optional(),
  arrivalCountry: z.string().min(1, "Le pays d'arrivée est requis"),
  arrivalCity: z.string().min(1, "La ville d'arrivée est requise"),
  arrivalLocation: z.string().min(1, "L'aéroport d'arrivée est requis"),
  arrivalLocationIATA: z.string().optional(),
  arrivalTerminal: z.string().optional(),
  arrivalDate: z.string().min(1, "La date d'arrivée est requise"),
  arrivalTime: z.string().min(1, "L'heure d'arrivée est requise"),
  arrivalInformation: z.string().optional(),
  hasBaggageTransfer: z.boolean().default(true),
});

// Schéma pour les sièges attribués à une agence
export const autocarAgencySeatSchema = z.object({
  id: z.string().optional(),
  clientType: clientTypeSchema.optional().default("adult"),
  seatClass: z.string().optional().nullable(),
  category: seatCategorySchema.optional().default("standard"),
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
  sellingPrice: z.coerce
    .number()
    .min(0, "Le prix de vente ne peut pas être négatif")
    .optional(),
  quantity: z.coerce
    .number({
      invalid_type_error: "La quantité doit être un nombre",
    })
    .min(1, "Au moins un siège doit être attribué"),
  seatPurchaseId: z.string().optional(),
});

// Schéma pour les clients d'un vol
export const autocarClientSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string().optional(),
  seatClass: z.string().min(1, "La classe de siège est requise"),
});

// Schéma pour les agences attribuées à un vol
export const autocarAgencySchema = z.object({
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
  autocarAgencySeats: z.array(autocarAgencySeatSchema).optional(),
  autocarClients: z.array(autocarClientSchema).optional().default([]),
});

export const autocarRaw = z.object({
  // Informations de départ
  id: z.string().optional(),
  departureCountry: z
    .string({
      required_error: "Le pays de départ est requis",
    })
    .min(1, "Le pays de départ est requis"),
  departureCity: z
    .string({
      required_error: "La ville de départ est requise",
    })
    .min(1, "La ville de départ est requise"),
  departureStation: z
    .string({
      required_error: "L'endroit de départ est requis",
    })
    .min(1, "L'endroit de départ est requis"),
  flightNumber: z.string().optional(),
  departureTerminal: z.string().optional(),
  departureDate: z
    .string({
      required_error: "La date de départ est requise",
    })
    .min(1, "La date de départ est requise"),
  departureTime: z
    .string({
      required_error: "L'heure de départ est requise",
    })
    .min(1, "L'heure de départ est requise"),
  driverName: z.string().nullable().optional(),
  driverPhone: z.string().nullable().optional(),
  departureGateTime: z.string().nullable().optional(),
  departureGatePlace: z.string().nullable().optional(),
  departureInformation: z.string().nullable().optional(),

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
  arrivalStation: z
    .string({
      required_error: "L'endroit d'arrivée est requis",
    })
    .min(1, "L'endroit d'arrivée est requis"),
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
  arrivalInformation: z.string().nullable().optional(),

  // Informations générales
  autocarNumber: z
    .string({
      invalid_type_error:
        "Le numéro de l'autocar doit être une chaîne de caractères",
    })
    .optional(),
  company: z.string().nullable().optional(),
  autocarType: z.string().nullable().optional(),
  prestationType: z.string().nullable().optional(),
  totalSeats: z.coerce
    .number()
    .min(1, "Le nombre total de sièges doit être au moins 1"),

  // Documents et pièces jointes
  documents: z.array(documentSchema).optional().default([]),

  // Classes de vol et options
  autocarClasses: z.array(autocarClassSchema).optional(),
  autocarOptions: z.array(autocarOptionSchema).optional(),

  // Achats de sièges
  seatPurchases: z.array(seatPurchaseItemSchema).optional(),

  // Escales
  stopovers: z.array(autocarStopoverSchema).optional().default([]),
});

export const autocarSchema = autocarRaw
  .refine(
    (data) => {
      const arrivalDate = new Date(
        `${data.arrivalDate}T${data.arrivalTime || "00:00"}`
      );
      const departureDate = new Date(
        `${data.departureDate}T${data.departureTime || "00:00"}`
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
      const totalAvailableSeats = data.autocarClasses.reduce(
        (sum, autocarClass) => sum + (autocarClass.availableSeats || 0),
        0
      );
      return data.totalSeats >= totalAvailableSeats;
    },
    {
      message:
        "Le nombre total de sièges ne peut pas être inférieur à la somme des sièges disponibles dans toutes les classes",
      path: ["totalSeats"],
    }
  )
  .superRefine((data, ctx) => {
    if (!data.stopovers || data.stopovers.length === 0) return;

    const autocarDepartureDate = new Date(
      `${data.departureDate}${
        data.departureTime ? `T${data.departureTime}` : ""
      }`
    );
    const autocarArrivalDate = new Date(
      `${data.arrivalDate}${data.arrivalTime ? `T${data.arrivalTime}` : ""}`
    );

    data.stopovers.forEach((stopover, index) => {
      const stopoverArrivalDate = new Date(
        `${stopover.arrivalDate}${
          stopover.arrivalTime ? `T${stopover.arrivalTime}` : ""
        }`
      );
      const stopoverDepartureDate = new Date(
        `${stopover.departureDate}${
          stopover.departureTime ? `T${stopover.departureTime}` : ""
        }`
      );

      // Pour une escale, la date/heure d'arrivée doit précéder la date/heure de départ
      if (stopoverDepartureDate <= stopoverArrivalDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "La date/heure de départ de l'escale doit être postérieure à la date/heure d'arrivée",
          path: ["stopovers", index, "departureDate"],
        });
      }

      // Vérifie que l'escale est comprise entre le départ et l'arrivée du vol
      if (
        stopoverArrivalDate < autocarDepartureDate ||
        stopoverDepartureDate > autocarArrivalDate
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "L'escale doit être comprise entre le départ et l'arrivée du vol",
          path: ["stopovers", index, "arrivalDate"],
        });
      }
    });
  })
  .superRefine((data, ctx) => {
    if (data.seatPurchases && data.seatPurchases.length > 0) {
      const totalPurchasedSeats = data.seatPurchases.reduce(
        (sum, purchase, index) => {
          const quantity = Number(purchase.quantity);
          if (isNaN(quantity) || quantity < 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Le nombre de sièges doit être un nombre positif",
              path: ["seatPurchases", index, "quantity"],
            });
            return sum;
          }
          return sum + quantity;
        },
        0
      );

      if (totalPurchasedSeats > data.totalSeats) {
        // Trouver l'index du premier achat de siège qui dépasse la limite
        const problematicIndex = data.seatPurchases.findIndex((_, index) => {
          const subtotal = data.seatPurchases
            .slice(0, index + 1)
            .reduce((sum, p) => sum + Number(p.quantity), 0);
          return subtotal > data.totalSeats;
        });

        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Le total des sièges achetés (${totalPurchasedSeats}) dépasse le nombre total de sièges disponibles (${data.totalSeats})`,
          path: [
            "seatPurchases",
            problematicIndex >= 0 ? problematicIndex : 0,
            "quantity",
          ],
        });
      }
    }
  });

export const autocarFormExtendedSchema = autocarRaw.extend({
  totalAllocatedSeats: z.number().optional(),
});

export type AutocarRawData = z.infer<typeof autocarFormExtendedSchema>;
export type AutocarFormData = z.infer<typeof autocarSchema>;
export type AutocarClassFormData = z.infer<typeof autocarClassSchema>;
export type AutocarOptionFormData = z.infer<typeof autocarOptionSchema>;
export type AutocarStopoverFormData = z.infer<typeof autocarStopoverSchema>;
export type AutocarAgencyFormData = z.infer<typeof autocarAgencySchema>;
export type AutocarAgencySeatFormData = z.infer<typeof autocarAgencySeatSchema>;
export type AutocarClientFormData = z.infer<typeof autocarClientSchema>;

export type AutocarWithMaxBaggageWeight = AutocarRawData & {
  autocarAgencies: AutocarAgencyFormData[];
  maxHandLuggageWeight?: number;
  maxHoldLuggageWeight?: number;
};
