import { z } from "zod";
import { AgeType, documentSchema } from "./index";
import {
  seatPurchaseItemSchema,
  seatCategorySchema,
  seatBaggageSchema,
} from "./seatPurchase";

export enum FlightAgencySeatAllocationType {
  ALLOTMENT = "allotment",
  SALE = "sale",
}

export const transportClassSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  name: z.string().min(1, "Le nom de la classe est requis"),
  availableSeats: z.coerce
    .number({
      invalid_type_error: "Les 'sièges disponibles' doit être un nombre",
    })
    .optional()
    .nullable(),
  price: z.coerce
    .number()
    .min(0, "Le prix ne peut pas être négatif")
    .optional()
    .nullable(),
  baggageWeight: z.coerce
    .number()
    .min(0, "Le poids des bagages ne peut pas être négatif")
    .optional()
    .nullable(),
});

export const transportOptionSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  type: z.string().min(1, "Le type d'option est requis"),
  details: z.string().optional(),
});

// Schéma pour les escales de vol
export const flightStopoverSchema = z.object({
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
export const transportAgencySeatSchema = z.object({
  id: z.string().optional(),
  order: z.number().optional(),
  ageTypeId: z.string().optional().nullable().default(null),
  isAllAges: z.boolean().default(false),
  seatClass: z.string().optional().nullable(),
  category: seatCategorySchema.optional().default("standard"),
  basePrice: z.coerce
    .number({
      invalid_type_error: "Le prix de base doit être un nombre",
    })
    .min(0, "Le prix ne peut pas être négatif"),
  totalPrice: z.coerce.number().optional().nullable(),
  tax: z.coerce
    .number({
      invalid_type_error: "La taxe d'aéroport doit être un nombre",
    })
    .min(0, "La taxe ne peut pas être négative"),
  pricePerPax: z.coerce
    .number({
      invalid_type_error: "Le prix par PAX doit être un nombre",
    })
    .min(0, "Le prix par PAX ne peut pas être négatif")
    .optional(),
  sellingPrice: z.coerce
    .number()
    .min(0, "Le prix de vente ne peut pas être négatif")
    .optional(),
  quantityBase: z.coerce
    .number({
      invalid_type_error: "La quantité de base doit être un nombre",
    })
    .min(1, "Au moins un siège doit être attribué"),
  quantityMax: z.coerce
    .number({
      invalid_type_error: "La quantité max doit être un nombre",
    })
    .min(0, "La quantité max ne peut pas être négative")
    .optional()
    .default(0),
  seatPurchaseId: z.string().optional(),
  baggages: z.array(seatBaggageSchema).default([]),
  handLuggageIcon: z.string().optional(),
  date: z.string().optional().nullable(),
  currency: z.string().default("EUR"),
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
  transportAgencySeats: z.array(transportAgencySeatSchema).optional(),
  flightClients: z.array(flightClientSchema).optional().default([]),
});

export const keyValueSchema = z.object({
  key: z.string(),
  value: z.string(),
});

export const flightRaw = z.object({
  // Informations de départ
  id: z.string().optional(),
  departureCountry: z.string().optional(),
  departureCity: z.string().optional(),
  departureLocation: z.string().optional(),
  departureLocationIATA: z.string().optional(),
  departureTerminal: z.string().optional(),
  departureDate: z.string().optional(),
  departureTime: z.string().optional(),
  departureGateTime: z.string().optional(),
  departureGatePlace: z.string().optional(),
  departureInformation: z.string().optional(),

  // Informations d'arrivée
  arrivalCountry: z.string().optional(),
  arrivalCity: z.string().optional(),
  arrivalLocation: z.string().optional(),
  arrivalLocationIATA: z.string().optional(),
  arrivalTerminal: z.string().optional(),
  arrivalDate: z.string().optional(),
  arrivalTime: z.string().optional(),
  arrivalGMT: z.string().optional(),
  arrivalLandingTime: z.string().optional(),
  arrivalInformation: z.string().optional(),

  // Informations générales
  transportNumber: z.string().optional(),
  transportCompany: z.string().optional(),
  transportType: z.string().optional(),
  transportMode: z.enum(["FLIGHT", "AUTOCAR", "TRAIN", "flight", "autocar", "train"]).optional().default("FLIGHT"),
  totalSeats: z.coerce.number().optional(),

  // Champs spécifiques autocar
  driverName: z.string().optional(),
  driverPhone: z.string().optional(),
  prestationType: z.string().optional(),

  // Trip association
  tripId: z.string().optional().nullable(),
  direction: z.enum(["aller", "retour"]).optional().nullable(),

  // Documents et pièces jointes
  documents: z.array(documentSchema).optional().default([]),

  // Classes de vol et options
  transportClasses: z.array(transportClassSchema).optional(),
  transportOptions: z.array(transportOptionSchema).optional(),

  // Achats de sièges
  seatPurchases: z.array(seatPurchaseItemSchema).optional(),

  // Escales
  stopovers: z.array(flightStopoverSchema).optional().default([]),
  transportAgencySeats: z
    .array(transportAgencySeatSchema)
    .optional()
    .default([]),
  transportAgencySeatsAllotment: z
    .array(transportAgencySeatSchema)
    .optional()
    .default([]),
  responsibleAndNames: z.array(keyValueSchema).optional().default([]),
  allotmentBlocks: z
    .array(
      z.object({
        id: z.string().optional(),
        agencyType: z.string().optional(),
        agencyName: z.string().optional(),
        seats: z.array(transportAgencySeatSchema).default([]),
      })
    )
    .optional()
    .default([]),
  allotmentAgencies: z
    .array(
      z.object({
        id: z.string().optional(),
        agencyName: z.string().min(1, "Le nom de l'agence est requis"),
        responsibleName: z.string().optional(),
        responsibleRole: z.string().optional(),
        totalSeats: z.coerce.number().min(0),
        hasAccess: z.boolean().default(false),
        transportAgencySeats: z.array(transportAgencySeatSchema).default([]),
      })
    )
    .optional()
    .default([]),

  // Agences de voyage
  // flightAgencies: z.array(flightAgencySchema).optional(),
});

export const flightSchema = flightRaw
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
  .superRefine((data, ctx) => {
    if (!data.stopovers || data.stopovers.length === 0) return;

    const flightDepartureDate = new Date(
      `${data.departureDate}${
        data.departureTime ? `T${data.departureTime}` : ""
      }`
    );
    const flightArrivalDate = new Date(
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

      if (stopoverDepartureDate <= stopoverArrivalDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "La date/heure de départ de l'escale doit être postérieure à la date/heure d'arrivée",
          path: ["stopovers", index, "departureDate"],
        });
      }

      if (
        stopoverArrivalDate < flightDepartureDate ||
        stopoverDepartureDate > flightArrivalDate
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
    const totalPurchasedSeats =
      data.seatPurchases?.reduce(
        (sum, purchase) => sum + Number(purchase.quantity || 0),
        0
      ) || 0;

    // Calculer les sièges de vente
    const saleBaseSeats =
      data.transportAgencySeats?.reduce(
        (sum, seat) => sum + Number(seat.quantityBase || 0),
        0
      ) || 0;

    const saleMaxSeats =
      data.transportAgencySeats?.reduce(
        (sum, seat) => sum + Number(seat.quantityMax || 0),
        0
      ) || 0;

    // Calculer les sièges des agences d'allotement
    const allotmentAgenciesBaseSeats =
      data.allotmentAgencies?.reduce(
        (sum, agency) =>
          sum +
          (agency.transportAgencySeats?.reduce(
            (agencySum, seat) => agencySum + Number(seat.quantityBase || 0),
            0
          ) || 0),
        0
      ) || 0;

    const allotmentAgenciesMaxSeats =
      data.allotmentAgencies?.reduce(
        (sum, agency) =>
          sum +
          (agency.transportAgencySeats?.reduce(
            (agencySum, seat) => agencySum + Number(seat.quantityMax || 0),
            0
          ) || 0),
        0
      ) || 0;

    // Total des sièges alloués (vente + allotement)
    const totalBaseSeats = saleBaseSeats + allotmentAgenciesBaseSeats;
    const totalMaxSeats = saleMaxSeats + allotmentAgenciesMaxSeats;
    const totalAllocatedSeats = totalBaseSeats + totalMaxSeats;

    // Vérifier que le total ne dépasse pas les sièges achetés
    if (totalAllocatedSeats > totalPurchasedSeats) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Le nombre de sièges alloués et en vente (${totalBaseSeats}) dépasse le nombre de sièges achetés (${totalPurchasedSeats}). Détail: vente ${saleBaseSeats}, allotement ${allotmentAgenciesBaseSeats}`,
        path: ["transportAgencySeats"],
      });
    }

    // Vérifier la capacité totale du vol
    if (totalPurchasedSeats > data.totalSeats) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Le nombre de sièges achetés dépasse la capacité du vol`,
        path: ["seatPurchases"],
      });
    }

    // Vérifier individuellement chaque seat de vente pour les erreurs de quantité
    if (data.transportAgencySeats && data.transportAgencySeats.length > 0) {
      data.transportAgencySeats.forEach((seat, index) => {
        const quantityBase = Number(seat.quantityBase);
        if (isNaN(quantityBase) || quantityBase < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Le nombre de sièges de base doit être un nombre positif",
            path: ["transportAgencySeats", index, "quantityBase"],
          });
        }
      });
    }

    // Vérifier individuellement chaque seat d'allotement pour les erreurs de quantité
    if (
      data.transportAgencySeatsAllotment &&
      data.transportAgencySeatsAllotment.length > 0
    ) {
      data.transportAgencySeatsAllotment.forEach((seat, index) => {
        const quantityBase = Number(seat.quantityBase);
        if (isNaN(quantityBase) || quantityBase < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Le nombre de sièges de base doit être un nombre positif",
            path: ["transportAgencySeatsAllotment", index, "quantityBase"],
          });
        }
      });
    }

    // Vérifier individuellement chaque seatPurchase pour les erreurs de quantité
    if (data.seatPurchases && data.seatPurchases.length > 0) {
      data.seatPurchases.forEach((purchase, index) => {
        const quantity = Number(purchase.quantity);
        if (isNaN(quantity) || quantity < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Le nombre de sièges doit être un nombre positif",
            path: ["seatPurchases", index, "quantity"],
          });
        }
      });
    }
  })
  // Validation conditionnelle basée sur transportMode
  .superRefine((data, ctx) => {
    const mode = (data.transportMode || "flight").toLowerCase();

    // Validation pour les vols
    if (mode === "flight") {
      if (!data.departureCountry) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le pays de départ est requis pour un vol",
          path: ["departureCountry"],
        });
      }
      if (!data.departureCity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La ville de départ est requise pour un vol",
          path: ["departureCity"],
        });
      }
      if (!data.departureLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'aéroport de départ est requis pour un vol",
          path: ["departureLocation"],
        });
      }
      if (!data.arrivalCountry) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le pays d'arrivée est requis pour un vol",
          path: ["arrivalCountry"],
        });
      }
      if (!data.arrivalCity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La ville d'arrivée est requise pour un vol",
          path: ["arrivalCity"],
        });
      }
      if (!data.arrivalLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'aéroport d'arrivée est requis pour un vol",
          path: ["arrivalLocation"],
        });
      }
      if (!data.departureDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La date de départ est requise pour un vol",
          path: ["departureDate"],
        });
      }
      if (!data.departureTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'heure de départ est requise pour un vol",
          path: ["departureTime"],
        });
      }
      if (!data.arrivalDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La date d'arrivée est requise pour un vol",
          path: ["arrivalDate"],
        });
      }
      if (!data.arrivalTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'heure d'arrivée est requise pour un vol",
          path: ["arrivalTime"],
        });
      }
      if (!data.transportCompany) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La compagnie aérienne est requise pour un vol",
          path: ["transportCompany"],
        });
      }
    }

    // Validation pour les autocars
    if (mode === "autocar") {
      if (!data.departureCity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La ville de départ est requise pour un autocar",
          path: ["departureCity"],
        });
      }
      if (!data.departureLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La gare de départ est requise pour un autocar",
          path: ["departureLocation"],
        });
      }
      if (!data.arrivalCity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La ville d'arrivée est requise pour un autocar",
          path: ["arrivalCity"],
        });
      }
      if (!data.arrivalLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La gare d'arrivée est requise pour un autocar",
          path: ["arrivalLocation"],
        });
      }
      if (!data.departureDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La date de départ est requise pour un autocar",
          path: ["departureDate"],
        });
      }
      if (!data.departureTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'heure de départ est requise pour un autocar",
          path: ["departureTime"],
        });
      }
      if (!data.transportCompany) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La compagnie de bus est requise pour un autocar",
          path: ["transportCompany"],
        });
      }
      if (!data.driverName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le nom du chauffeur est requis pour un autocar",
          path: ["driverName"],
        });
      }
    }

    // Validation commune pour tous les types de transport qui ont des sièges
    if (data.totalSeats && data.totalSeats < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le nombre total de sièges doit être au moins 1",
        path: ["totalSeats"],
      });
    }
  });

export const flightFormExtendedSchema = flightRaw.extend({
  totalAllocatedSeats: z.number().optional(),
});

export type FlightRawData = z.infer<typeof flightFormExtendedSchema>;
export type FlightFormData = z.infer<typeof flightSchema>;
export type TransportClassFormData = z.infer<typeof transportClassSchema>;
export type TransportOptionFormData = z.infer<typeof transportOptionSchema>;
export type FlightStopoverFormData = z.infer<typeof flightStopoverSchema>;
export type FlightAgencyFormData = z.infer<typeof flightAgencySchema>;
export type FlightAgencySeatFormData = z.infer<
  typeof transportAgencySeatSchema
> & { ageType?: AgeType };
export type FlightClientFormData = z.infer<typeof flightClientSchema>;

export type AllotmentBlock = {
  id?: string;
  agencyType?: string;
  agencyName?: string;
  seats: FlightAgencySeatFormData[];
};

export type AllotmentAgency = {
  id?: string;
  agencyName: string;
  responsibleName?: string;
  responsibleRole?: string;
  totalSeats: number;
  hasAccess: boolean;
  transportAgencySeats: FlightAgencySeatFormData[];
};

export type FlightWithMaxBaggageWeight = FlightRawData & {
  flightAgencies: FlightAgencyFormData[];
  maxHandLuggageWeight?: number;
  maxHoldLuggageWeight?: number;
  transportAgencySeats: FlightAgencySeat[];
  allotmentAgencies?: AllotmentAgency[];
  tripId?: string | null;
  direction?: "aller" | "retour" | null;
  tripName?: string | null;
};

export interface FlightAgencySeat {
  id: string;
  ageTypeId?: string;
  isAllAges: boolean;
  seatClass: string;
  category: string;
  basePrice: number;
  tax: number;
  sellingPrice: number;
  quantityBase: number;
  quantityMax: number;
  currency: string;
  allocationType?: FlightAgencySeatAllocationType;
  groupName?: string;
  flightAgencyId: string;
  order?: number;
  createdAt?: Date;
  updatedAt?: Date;
  ageType?: AgeType;
}
