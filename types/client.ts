import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const contactInformationSchema = z.object({
  phone: z.string().optional(),
  homePhone: z.string().optional(),
  officePhone: z.string().optional(),
  email: z.string().email("Email invalide").optional(),
  fax: z.string().optional(),
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
});

const personalInformationSchema = z.object({
  civility: z.string().min(1, "Le sexe est requis"),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  birthDate: z.string().min(1, "La date de naissance est requise"),
  birthPlace: z.string().min(1, "Le lieu de naissance est requis"),
  nationality: z.string().min(1, "La nationalité est requise"),
  profession: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  info: z.string().optional(),
  age: z.number().optional(),
  photo: z.string().optional(),
});

export const secondaryAddressSchema = z.object({
  id: z.string().optional(),
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  fax: z.string().optional(),
  dbId: z.string().optional(),
});

/** Schéma pour un client adjoint */
export const linkedClientSchema = z.object({
  id: z.string().optional().default(uuidv4()),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  dbId: z.string().optional(),
  isActive: z.boolean().optional().default(true),
  relationship: z.string().min(1, "Le type de relation est requis"),
});

export type LinkedClientFormData = z.infer<typeof linkedClientSchema>;

/** Schéma pour le formulaire global client */
export const clientSchema = z.object({
  id: z.string().optional(),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  company: z.string().optional(),

  secondaryAddresses: z.array(secondaryAddressSchema).optional().default([]),
  linkedClients: z.array(linkedClientSchema).optional().default([]),
});

export type SecondaryAddress = z.infer<typeof secondaryAddressSchema>;
export type ClientFormData = z.infer<typeof clientSchema>;
