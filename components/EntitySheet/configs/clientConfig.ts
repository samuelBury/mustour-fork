import { z } from "zod";
import { EntitySheetConfig, transformStringField } from "./types";
import { SECTION_IDS } from "../constants";
import {
  baseAddressSchema,
  baseContactSchema,
  basePersonSchema,
  baseRatingInfoSchema,
  baseLogoPhotoSchema,
  secondaryAddressSchema,
  baseDocumentsSchema,
} from "./commonSchemas";
import { ENTITY_THEMES } from "./themes";

const contactInformationSchema = baseAddressSchema
  .merge(baseContactSchema)
  .extend({
    homePhone: z.string().optional(),
    officePhone: z.string().optional(),
  });

const personalInformationSchema = basePersonSchema
  .merge(baseRatingInfoSchema)
  .extend({
    birthDate: z.string().optional().nullish(),
    birthPlace: z.string().nullish().transform(transformStringField),
    nationality: z.string().optional().nullish(),
    profession: z.string().optional().nullish().transform(transformStringField),
    company: z.string().optional(),
    photo: baseLogoPhotoSchema,
  });

const linkedClientSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),
  isActive: z.boolean().optional().default(true),
  relationship: z.string().min(1, "Le type de relation est requis"),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  ...baseDocumentsSchema.shape,
});

export const clientSchema = z.object({
  id: z.string().optional(),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  ...baseDocumentsSchema.shape,
  secondaryAddresses: z.array(secondaryAddressSchema).optional().default([]),
  linkedClients: z.array(linkedClientSchema).optional().default([]),
});

export type ClientFormData = z.infer<typeof clientSchema>;
export type LinkedClientFormData = z.infer<typeof linkedClientSchema>;

export const clientConfig: EntitySheetConfig = {
  entityType: "client",
  entityLabel: "Client",
  schema: clientSchema,
  apiEndpoint: "/api/client",
  theme: ENTITY_THEMES.client,
  features: {
    hasLinkedEntities: true,
    hasSecondaryAddresses: true,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true,
    hasButtons: true,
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
