import { z } from "zod";
import { DocumentData } from "@/types";

// Types de période
export enum PeriodType {
  WEEKDAYS = "weekdays",
  WEEKEND = "weekend",
  WEEKLY = "weekly",
  MONTHLY = "monthly",
}

export const periodTypeOptions = [
  { value: PeriodType.WEEKDAYS, label: "Jours de semaine (lundi à vendredi)" },
  { value: PeriodType.WEEKEND, label: "Week-end (samedi, dimanche)" },
  { value: PeriodType.WEEKLY, label: "Hebdomadaire (tarif par semaine)" },
  { value: PeriodType.MONTHLY, label: "Mensuel (tarif mensuel)" },
];

// Options de devise
export const currencyOptions = [
  { value: "EUR", label: "Euro (€)" },
  { value: "USD", label: "Dollar US ($)" },
  { value: "GBP", label: "Livre Sterling (£)" },
  { value: "CHF", label: "Franc Suisse (CHF)" },
  { value: "CAD", label: "Dollar Canadien (C$)" },
];

// Schéma pour la période tarifaire principale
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

// Schéma pour la sous-période tarifaire
export const pricingSubPeriodSchema = z.object({
  startDate: z.string().min(1, "La date de début est requise"),
  endDate: z.string().min(1, "La date de fin est requise"),
  periodType: z.string().min(1, "Le type de période est requis"),
  pricingPeriodId: z.string().min(1, "L'ID de la période est requis"),
});

// Types dérivés des schémas
export type PricingPeriodFormData = z.infer<typeof pricingPeriodSchema> & {
  id?: string;
  documents?: DocumentData[];
  documentsToDelete?: string[];
};

export type PricingSubPeriodFormData = z.infer<
  typeof pricingSubPeriodSchema
> & {
  id?: string;
};

// Type avec informations sur les chevauchements
export type PricingPeriodWithOverlaps = PricingPeriodFormData & {
  hasOverlaps?: boolean;
  overlappingPeriods?: Array<{
    id: string;
    name: string;
    startDate: string;
    endDate: string;
  }>;
};

export type PricingSubPeriodWithOverlaps = PricingSubPeriodFormData & {
  hasOverlaps?: boolean;
  overlappingPeriods?: Array<{ id: string; periodType: string }>;
};

// Type pour le résultat de vérification des chevauchements
export interface OverlapCheckResult {
  hasOverlaps: boolean;
  overlappingPeriods: Array<{
    id: string;
    name: string;
    startDate: string;
    endDate: string;
  }>;
}
