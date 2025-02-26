import { z } from "zod";

export enum HostingType {
  HOTEL = "HOTEL",
  RESORT = "RESORT",
  HOLYDAY_VILLAGE = "HOLYDAY_VILLAGE",
}

export const hostingSchema = z.object({
  title: z.string().min(1, "Le nom est requis"),
  address: z.string().min(1, "L'adresse est requise"),
  city: z.string().min(1, "La ville est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  region: z.string().min(1, "La région est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone1: z.string().optional(),
  phone2: z.string().optional(),
  fax: z.string().optional(),
  website: z.string().optional(),
  category: z.string().optional(),
  rating: z.number().min(1).max(5),
  company: z.string().optional(),
  contact: z.string().optional(),
  responsible: z.string().optional(),
  exchangeRate: z.string().optional(),
  typeOfPlace: z.string().optional(),
  hostingType: z.nativeEnum(HostingType),
});

export type HostingFormData = z.infer<typeof hostingSchema>;
