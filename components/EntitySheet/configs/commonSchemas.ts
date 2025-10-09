import { z } from "zod";
import { commonFieldSchemas, transformStringField } from "./types";
import { documentSchema, fileSchema } from "@/types";

export const baseAddressSchema = z.object({
  address: z
    .string()
    .min(1, "L'adresse est requise")
    .transform(transformStringField),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z
    .string()
    .min(1, "La ville est requise")
    .transform(transformStringField),
  country: z.string().min(1, "Le pays est requis"),
});

export const baseContactSchema = z.object({
  phone: commonFieldSchemas.phone,
  email: commonFieldSchemas.email,
  fax: z.string().optional(),
});

export const basePersonSchema = z.object({
  civility: z.string({
    required_error: "La civilité est requise",
  }),
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .transform(transformStringField),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .transform(transformStringField),
});

export const baseLegalInfoSchema = z.object({
  siret: z.string().optional(),
  vatNumber: z.string().optional(),
  registrationNumber: z.string().optional(),
});

export const baseWebInfoSchema = z.object({
  website: z.string().url().optional().or(z.literal("")),
  description: z.string().optional(),
});

export const baseRatingInfoSchema = z.object({
  rating: z
    .number()
    .min(0, "La note doit être supérieure ou égale à 0")
    .max(5, "La note doit être inférieure ou égale à 5")
    .optional(),
  info: z.string().optional(),
});

export const baseLogoPhotoSchema = z
  .union([z.string(), fileSchema, z.null()])
  .optional();

export const secondaryAddressSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  ...baseAddressSchema.shape,
  phone: z.string().optional().nullish(),
  officePhone: z.string().optional().nullish(),
  email: commonFieldSchemas.email,
  fax: z.string().optional().nullish(),
});

export const baseDocumentsSchema = z.object({
  documents: z.array(documentSchema).optional().default([]),
});

export type SecondaryAddressFormData = z.infer<typeof secondaryAddressSchema>;
