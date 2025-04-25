import { z } from "zod";

export const currencyOptions = [
  { value: "EUR", label: "Euro (€)" },
  { value: "USD", label: "Dollar US ($)" },
  { value: "GBP", label: "Livre Sterling (£)" },
  { value: "CHF", label: "Franc Suisse (CHF)" },
  { value: "CAD", label: "Dollar Canadien (C$)" },
];

export const pricingPeriodSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(3, "Le nom doit contenir au moins 3 caractères"),
    startDate: z.string().refine((val) => new Date(val) instanceof Date, {
      message: "Date de début invalide",
    }),
    endDate: z.string().refine((val) => new Date(val) instanceof Date, {
      message: "Date de fin invalide",
    }),
    currency: z.string().min(1, "Veuillez sélectionner une devise"),
    minStay: z
      .number()
      .int()
      .min(1, "Le séjour minimum doit être d'au moins 1 nuit"),
    maxStay: z
      .number()
      .int()
      .min(1, "Le séjour maximum doit être d'au moins 1 nuit"),
    hostingId: z.string().optional(),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start < end;
    },
    {
      message: "La date de fin doit être postérieure à la date de début",
      path: ["endDate"],
    }
  )
  .refine(
    (data) => {
      return data.minStay <= data.maxStay;
    },
    {
      message: "Le séjour minimum ne peut pas être supérieur au séjour maximum",
      path: ["minStay"],
    }
  );

export type PricingPeriodFormData = z.infer<typeof pricingPeriodSchema>;

export interface PricingPeriodWithOverlaps extends PricingPeriodFormData {
  hasOverlaps?: boolean;
  overlappingPeriods?: { id: string; name: string }[];
}
