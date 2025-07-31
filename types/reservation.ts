import { z } from "zod";

export const ReservationFormSchema = z.object({
  tripId: z.string().min(1, "Veuillez sélectionner un voyage"),
  clientId: z.string().optional(),
  temporaryClient: z
    .object({
      firstName: z.string().min(1, "Prénom requis"),
      lastName: z.string().min(1, "Nom requis"),
      email: z.string().email("Email invalide").optional().or(z.literal("")),
      phone: z.string().optional(),
    })
    .optional(),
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
    label: "Demande",
    color: "#3B82F6",
    bgColor: "bg-blue-500",
    textColor: "text-blue-500",
    bgLight: "bg-blue-50",
  },
  QUOTE: {
    label: "Devis",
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
