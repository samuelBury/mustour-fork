import { z } from "zod";
import {
  EntitySheetConfig,
  commonFieldSchemas,
  transformStringField,
} from "./types";
import { documentSchema, fileSchema } from "@/types";
import { SECTION_IDS } from "../constants";

const contactInformationSchema = z.object({
  phone: commonFieldSchemas.phone,
  homePhone: commonFieldSchemas.phone,
  officePhone: commonFieldSchemas.phone,
  email: commonFieldSchemas.email,
  fax: z.string().optional(),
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

const personalInformationSchema = z.object({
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
  birthDate: z.string().optional().nullish(),
  birthPlace: z.string().nullish().transform(transformStringField),
  nationality: z.string().optional().nullish(),
  profession: z.string().optional().nullish().transform(transformStringField),
  rating: z
    .number()
    .min(0, "La note doit être supérieure ou égale à 0")
    .max(5, "La note doit être inférieure ou égale à 5")
    .optional(),
  info: z.string().optional(),
  company: z.string().optional(),
  photo: z.union([z.string(), fileSchema, z.null()]).optional(),
});

const secondaryAddressSchema = z.object({
  id: z.string().optional(),
  address: z
    .string()
    .min(1, "L'adresse secondaire est requise")
    .transform(transformStringField),
  postalCode: z.string().min(1, "Le code postal secondaire est requis"),
  city: z
    .string()
    .min(1, "La ville secondaire est requise")
    .transform(transformStringField),
  country: z.string().min(1, "Le pays secondaire est requis"),
  phone: z.string().optional().nullish(),
  officePhone: z.string().optional().nullish(),
  email: commonFieldSchemas.email,
  fax: z.string().optional().nullish(),
  dbId: z.string().optional(),
});

const linkedClientSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  isActive: z.boolean().optional().default(true),
  relationship: z.string().min(1, "Le type de relation est requis"),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  documents: z.array(documentSchema).optional().default([]),
});

export const clientSchema = z.object({
  id: z.string().optional(),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  documents: z.array(documentSchema).optional().default([]),
  secondaryAddresses: z.array(secondaryAddressSchema).optional().default([]),
  linkedClients: z.array(linkedClientSchema).optional().default([]),
});

export type ClientFormData = z.infer<typeof clientSchema>;
export type LinkedClientFormData = z.infer<typeof linkedClientSchema>;
export type SecondaryAddressFormData = z.infer<typeof secondaryAddressSchema>;

export const clientConfig: EntitySheetConfig = {
  entityType: "client",
  entityLabel: "Client",
  schema: clientSchema,
  apiEndpoint: "/api/client",
  features: {
    hasLinkedEntities: true,
    hasSecondaryAddresses: true,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true,
  },
  sections: [
    {
      id: SECTION_IDS.PERSONAL,
      title: "Informations personnelles",
      color: "#ffffff",
      fields: [
        {
          name: "civility",
          label: "Civilité",
          type: "select",
          required: true,
          options: [
            { label: "Sélectionner une civilité", value: "" },
            { label: "Monsieur", value: "Monsieur" },
            { label: "Madame", value: "Madame" },
          ],
        },
        {
          name: "firstName",
          label: "Prénom",
          type: "text",
          required: true,
          placeholder: "Prénom",
        },
        {
          name: "lastName",
          label: "Nom",
          type: "text",
          required: true,
          placeholder: "Nom",
        },
        {
          name: "birthDate",
          label: "Né le",
          type: "date",
          placeholder: "Date de naissance",
        },
        {
          name: "birthPlace",
          label: "Né à",
          type: "text",
          placeholder: "Paris",
        },
        {
          name: "nationality",
          label: "Nationalité",
          type: "select",
          options: [], // Will be populated dynamically
        },
        {
          name: "profession",
          label: "Profession",
          type: "text",
          placeholder: "Profession",
        },
        {
          name: "rating",
          label: "Note",
          type: "number",
        },
        {
          name: "info",
          label: "Informations",
          type: "textarea",
        },
        {
          name: "company",
          label: "Société",
          type: "select",
          options: [], // Will be populated dynamically
        },
      ],
    },
    {
      id: SECTION_IDS.CONTACT,
      title: "Coordonnées",
      color: "#166678",
      fields: [
        {
          name: "address",
          label: "Adresse",
          type: "text",
          required: true,
          placeholder: "Adresse",
        },
        {
          name: "postalCode",
          label: "Code postal",
          type: "text",
          required: true,
          placeholder: "Code postal",
        },
        {
          name: "city",
          label: "Ville",
          type: "text",
          required: true,
          placeholder: "Ville",
        },
        {
          name: "country",
          label: "Pays",
          type: "select",
          required: true,
          options: [], // Will be populated dynamically
        },
        {
          name: "phone",
          label: "Téléphone",
          type: "phone",
          placeholder: "Téléphone",
        },
        {
          name: "homePhone",
          label: "Téléphone domicile",
          type: "phone",
          placeholder: "Téléphone domicile",
        },
        {
          name: "officePhone",
          label: "Téléphone bureau",
          type: "phone",
          placeholder: "Téléphone bureau",
        },
        {
          name: "email",
          label: "Email",
          type: "email",
          placeholder: "Email",
        },
      ],
    },
    {
      id: SECTION_IDS.SECONDARY_ADDRESSES,
      title: "Coordonnées secondaires",
      color: "#d8d7c3",
      defaultFolded: true,
    },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial",
      color: "#166678",
    },
    {
      id: SECTION_IDS.LINKED_CLIENTS,
      title: "Clients Adjoints",
      color: "#d8d7c3",
    },
  ],
  messages: {
    success: "Client enregistré avec succès",
    error: "Erreur lors de l'enregistrement du client",
  },
};
