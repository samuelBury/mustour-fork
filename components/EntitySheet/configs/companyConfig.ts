import { z } from "zod";
import { EntitySheetConfig, transformStringField } from "./types";
import {
  baseAddressSchema,
  baseContactSchema,
  basePersonSchema,
  baseLegalInfoSchema,
  baseWebInfoSchema,
  baseRatingInfoSchema,
  baseLogoPhotoSchema,
  baseDocumentsSchema,
} from "./commonSchemas";

const companyInfoSchema = baseLegalInfoSchema
  .merge(baseWebInfoSchema)
  .merge(baseRatingInfoSchema)
  .extend({
    companyName: z
      .string()
      .min(2, "Le nom de la société doit contenir au moins 2 caractères")
      .transform(transformStringField),
    legalForm: z.string().optional(),
    capital: z.number().optional(),
    foundedDate: z.string().optional().nullish(),
    sector: z.string().optional(),
    employeeCount: z.number().optional(),
    logo: baseLogoPhotoSchema,
  });

const contactPersonSchema = basePersonSchema.extend({
  id: z.string().optional(),
  position: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  isPrimary: z.boolean().default(false),
});

const addressSchema = baseAddressSchema.merge(baseContactSchema);

export const companySchema = z.object({
  id: z.string().optional(),
  ...companyInfoSchema.shape,
  ...addressSchema.shape,
  contactPersons: z.array(contactPersonSchema).optional().default([]),
  ...baseDocumentsSchema.shape,
});

export type CompanyFormData = z.infer<typeof companySchema>;
export type ContactPersonFormData = z.infer<typeof contactPersonSchema>;

export const companyConfig: EntitySheetConfig = {
  entityType: "company",
  entityLabel: "Société",
  schema: companySchema,
  apiEndpoint: "/api/company",
  features: {
    hasLinkedEntities: false, // Companies don't have linked entities like clients
    hasSecondaryAddresses: true,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true, // For company logo
  },
  sections: [
    {
      id: "companyInfo",
      title: "Informations de la société",
      color: "#ffffff",
      fields: [
        {
          name: "companyName",
          label: "Nom de la société",
          type: "text",
          required: true,
          placeholder: "Nom de la société",
        },
        {
          name: "legalForm",
          label: "Forme juridique",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "SARL", value: "SARL" },
            { label: "SAS", value: "SAS" },
            { label: "SA", value: "SA" },
            { label: "SNC", value: "SNC" },
            { label: "Auto-entrepreneur", value: "AUTO" },
            { label: "Association", value: "ASSO" },
            { label: "Autre", value: "AUTRE" },
          ],
        },
        {
          name: "siret",
          label: "SIRET",
          type: "text",
          placeholder: "XXX XXX XXX XXXXX",
        },
        {
          name: "vatNumber",
          label: "N° TVA",
          type: "text",
          placeholder: "FR XX XXXXXXXXX",
        },
        {
          name: "registrationNumber",
          label: "RCS",
          type: "text",
          placeholder: "RCS Paris XXX XXX XXX",
        },
        {
          name: "capital",
          label: "Capital social",
          type: "number",
          placeholder: "10000",
        },
        {
          name: "foundedDate",
          label: "Date de création",
          type: "date",
        },
        {
          name: "sector",
          label: "Secteur d'activité",
          type: "text",
          placeholder: "Tourisme",
        },
        {
          name: "employeeCount",
          label: "Nombre d'employés",
          type: "number",
          placeholder: "10",
        },
        {
          name: "website",
          label: "Site web",
          type: "text",
          placeholder: "https://example.com",
        },
        {
          name: "rating",
          label: "Note",
          type: "number",
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
      ],
    },
    {
      id: "headquarters",
      title: "Siège social",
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
          name: "fax",
          label: "Fax",
          type: "phone",
          placeholder: "Fax",
        },
        {
          name: "email",
          label: "Email",
          type: "email",
          placeholder: "contact@societe.com",
        },
      ],
    },
    {
      id: "contactPersons",
      title: "Contacts",
      color: "#d8d7c3",
    },
    {
      id: "secondaryAddresses",
      title: "Établissements secondaires",
      color: "#d8d7c3",
      defaultFolded: true,
    },
    {
      id: "commercial",
      title: "Suivi commercial",
      color: "#166678",
    },
  ],
  messages: {
    success: "Société enregistrée avec succès",
    error: "Erreur lors de l'enregistrement de la société",
  },
};
