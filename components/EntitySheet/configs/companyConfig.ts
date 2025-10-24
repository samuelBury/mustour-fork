import { EntitySheetConfig } from "./types";
import { SECTION_IDS } from "../constants";
// Import des schémas depuis types/company.ts pour éviter la duplication
import {
  companySchema as baseCompanySchema,
  employeeSchema as baseEmployeeSchema,
  responsibleEmployeeSchema,
} from "@/types/company";

import { z } from "zod";
import { ENTITY_THEMES } from "./themes";

// Étendre le schéma company pour ajouter employeeCompanies (relation many-to-many) et responsible
// On garde employees pour compatibilité mais on ajoute employeeCompanies pour l'UI
export const companySchema = baseCompanySchema.extend({
  employeeCompanies: z.array(baseEmployeeSchema).optional().default([]),
  responsible: responsibleEmployeeSchema.optional(),
});

// Étendre le schéma employee pour ajouter dbId (utilisé dans l'UI)
export const employeeSchema = baseEmployeeSchema.extend({
  dbId: z.string().optional(),
});

export type CompanyFormData = z.infer<typeof companySchema>;
export type EmployeeFormData = z.infer<typeof employeeSchema>;

export const companyConfig: EntitySheetConfig = {
  entityType: "company",
  entityLabel: "Société",
  schema: companySchema,
  apiEndpoint: "/api/company",
  theme: ENTITY_THEMES.company,
  features: {
    hasLinkedEntities: true, // Activé pour gérer les employés
    hasSecondaryAddresses: false,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true, // For company logo
    hasButtons: true,
  },
  sections: [
    {
      id: "companyInfo",
      title: "Informations de la société",
      color: "#ffffff",
      fields: [
        {
          name: "legalForm",
          label: "Type",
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
          name: "name",
          label: "Nom",
          type: "text",
          required: true,
          placeholder: "Nom de la société",
        },
        {
          name: "nationality",
          label: "Nationalité",
          type: "select",
          options: [], // Will be populated dynamically
        },
        {
          name: "capital",
          label: "Capital",
          type: "number",
          placeholder: "10000",
        },
        {
          name: "vatNumber",
          label: "TVA",
          type: "text",
          placeholder: "FR XX XXXXXXXXX",
        },
        {
          name: "siret",
          label: "Siret",
          type: "text",
          placeholder: "XXX XXX XXX XXXXX",
        },
        {
          name: "apeCode",
          label: "APE",
          type: "text",
          placeholder: "Code APE",
        },
        {
          name: "rating",
          label: "Note",
          type: "number",
        },
        {
          name: "rcs",
          label: "RCS",
          type: "text",
          placeholder: "RCS Paris XXX XXX XXX",
        },

        {
          name: "sector",
          label: "Secteur d'activité",
          type: "text",
          placeholder: "Tourisme",
        },
        {
          name: "website",
          label: "Site web",
          type: "text",
          placeholder: "https://example.com",
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
        {
          name: "address",
          label: "Adresse",
          type: "text",
          placeholder: "Adresse",
        },
        {
          name: "postalCode",
          label: "Code postal",
          type: "text",
          placeholder: "Code postal",
        },
        {
          name: "city",
          label: "Ville",
          type: "text",
          placeholder: "Ville",
        },
        {
          name: "country",
          label: "Pays",
          type: "select",
          options: [], // Will be populated dynamically
        },
      ],
    },
    {
      id: SECTION_IDS.RESPONSIBLE,
      title: "Responsable",
      color: "#166678",
    },
    // {
    //   id: SECTION_IDS.CONTACT,
    //   title: "Contact",
    //   color: "#166678",
    //   fields: [
    //     {
    //       name: "address",
    //       label: "Adresse",
    //       type: "text",
    //       placeholder: "Adresse",
    //     },
    //     {
    //       name: "postalCode",
    //       label: "Code postal",
    //       type: "text",
    //       placeholder: "Code postal",
    //     },
    //     {
    //       name: "city",
    //       label: "Ville",
    //       type: "text",
    //       placeholder: "Ville",
    //     },
    //     {
    //       name: "phone",
    //       label: "Téléphone",
    //       type: "phone",
    //       placeholder: "Téléphone",
    //     },
    //     {
    //       name: "fax",
    //       label: "Bureau",
    //       type: "phone",
    //       placeholder: "Bureau",
    //     },
    //     {
    //       name: "email",
    //       label: "Mail",
    //       type: "email",
    //       placeholder: "contact@societe.com",
    //     },
    //   ],
    // },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial de l'entreprise",
      color: "#166678",
    },
    {
      id: "linkedEmployees",
      title: "Employés",
      color: "#d8d7c3",
      defaultFolded: false,
    },
  ],
  messages: {
    success: "Société enregistrée avec succès",
    error: "Erreur lors de l'enregistrement de la société",
  },
};
