import { z } from "zod";

// Définition des types de clients
export const clientTypeSchema = z
  .enum(["adult", "child", "infant"])
  .optional()
  .nullable();

// Définition des classes de vol
export const seatClassSchema = z.enum([
  "economy",
  "business",
  "firstClass",
  "premium",
]);

// Définition des catégories
export const seatCategorySchema = z.enum(["standard", "flexible", "premium"]);

// Définition des types de bagages
export const baggageTypeSchema = z.enum([
  "handLuggage", // Bagage à main
  "holdLuggage", // Bagage en soute
  "musical", // Instrument de musique
  "custom", // Type personnalisé
]);

// Schéma pour un bagage
export const seatBaggageSchema = z.object({
  id: z.string().optional(),
  baggageType: baggageTypeSchema,
  weight: z.coerce.number().min(0, "Le poids ne peut pas être négatif"),
  isIncluded: z.boolean().default(false),
  price: z.coerce
    .number()
    .min(0, "Le prix ne peut pas être négatif")
    .default(0),
  customType: z.string().optional().nullable(),
  handLuggageIcon: z.string().optional().nullable(), // Icône pour le bagage à main
  info: z.string().optional().nullable(), // Informations supplémentaires sur le bagage
});

// Schéma pour un achat de siège
export const seatPurchaseItemSchema = z.object({
  id: z.string().optional(),
  ageTypeId: z.string().optional().nullable(),
  isAllAges: z.boolean().default(false),
  clientType: clientTypeSchema,
  seatClass: z.string().optional().nullable(),
  category: seatCategorySchema,
  basePrice: z.coerce
    .number({
      invalid_type_error: "Le prix de base doit être un nombre",
    })
    .min(0, "Le prix ne peut pas être négatif"),
  totalPrice: z.coerce.number().optional().nullable(),
  airportTax: z.coerce
    .number({
      invalid_type_error: "La taxe doit être un nombre",
    })
    .min(0, "La taxe ne peut pas être négative"),
  pricePerPax: z.coerce
    .number({
      invalid_type_error: "Le prix par PAX doit être un nombre",
    })
    .min(0, "Le prix par PAX ne peut pas être négatif")
    .optional(),
  quantity: z.coerce
    .number({
      invalid_type_error: "Le nombre de sièges doit être un nombre",
    })
    .min(1, "Le nombre de sièges doit être au moins 1"),
  baggage: z
    .array(
      z.object({
        weight: z.coerce.number().min(0),
        description: z.string().optional(),
      })
    )
    .default([]),
  seatBaggages: z.array(seatBaggageSchema).default([]),
  commissions: z
    .array(
      z.object({
        type: z.string(),
        value: z.string(),
      })
    )
    .default([]),
  date: z.string().optional(),
  order: z.number().optional(),
  currency: z.string().default("EUR"),
});

// Schéma pour le formulaire d'achat complet
export const seatPurchaseFormSchema = z.object({
  flightId: z.string().optional(),
  purchaseItems: z.array(seatPurchaseItemSchema).default([]),
});

// Types générés à partir des schémas
export type ClientType = z.infer<typeof clientTypeSchema>;
export type SeatClass = z.infer<typeof seatClassSchema>;
export type SeatCategory = z.infer<typeof seatCategorySchema>;
export type BaggageType = z.infer<typeof baggageTypeSchema>;
export type SeatBaggage = z.infer<typeof seatBaggageSchema>;
import { AgeType } from "./index";

export type SeatPurchaseItem = z.infer<typeof seatPurchaseItemSchema> & {
  ageType?: AgeType;
};
export type SeatPurchaseFormData = z.infer<typeof seatPurchaseFormSchema>;

// Options pour les types de client
export const clientTypeOptions = [
  { value: "adult", label: "Adulte" },
  { value: "child", label: "Enfant" },
  { value: "infant", label: "Bébé" },
];

// Options pour les classes de siège
export const seatClassOptions = [
  { value: "economy", label: "Économique" },
  { value: "business", label: "Business" },
  { value: "firstClass", label: "Première Classe" },
  { value: "premium", label: "Premium" },
];

// Options pour les catégories
export const seatCategoryOptions = [
  { value: "all", label: "Tous" },
  { value: "economy", label: "Économique" },
  { value: "business", label: "Business" },
  { value: "firstClass", label: "Première Classe" },
  { value: "premium", label: "Premium" },
];

// Options pour les types de bagages
export const baggageTypeOptions = [
  {
    value: "handLuggage",
    label: "Bagage à main",
    defaultWeight: 10,
    defaultPrice: 0,
    defaultIncluded: true,
  },
  {
    value: "holdLuggage",
    label: "Bagage en soute",
    defaultWeight: 20,
    defaultPrice: 0,
    defaultIncluded: true,
  },
  {
    value: "musical",
    label: "Instrument de musique",
    defaultWeight: 15,
    defaultPrice: 50,
    defaultIncluded: false,
  },
  {
    value: "custom",
    label: "Autre",
    defaultWeight: 10,
    defaultPrice: 50,
    defaultIncluded: false,
  },
];

export interface PurchaseCost {
  basePrice: number;
  airportTax: number;
  totalCost: number;
  matchType:
    | "exact"
    | "partial-class-category"
    | "partial-class"
    | "partial-category"
    | "fallback"
    | "none";
  sourcePurchaseId?: string;
  totalPrice?: number;
}

export interface SeatPurchaseData {
  getPurchaseCost: (
    seatClass: string,
    category: string,
    ageTypeId?: string,
    isAllAges?: boolean
  ) => PurchaseCost;
}
