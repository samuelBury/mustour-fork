import { EntitySheetConfig } from "./types";
import { SECTION_IDS } from "../constants";
// Import des schémas depuis types/supplier.ts
import { supplierSchema as baseSupplierSchema } from "@/types/supplier";
import { employeeSchema as baseEmployeeSchema } from "@/types/company";
import { z } from "zod";
import { ENTITY_THEMES } from "./themes";

// Étendre le schéma supplier pour ajouter employeeCompanies (relation many-to-many)
// Exactement comme dans companyConfig.ts
export const supplierSchema = baseSupplierSchema.extend({
  employeeCompanies: z.array(baseEmployeeSchema).optional().default([]),
});

// Étendre le schéma employee pour ajouter dbId (utilisé dans l'UI)
export const employeeSchema = baseEmployeeSchema.extend({
  dbId: z.string().optional(),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;
export type EmployeeFormData = z.infer<typeof employeeSchema>;

export const supplierConfig: EntitySheetConfig = {
  entityType: "supplier",
  entityLabel: "Fournisseur",
  schema: supplierSchema,
  apiEndpoint: "/api/supplier",
  theme: ENTITY_THEMES.supplier,
  features: {
    hasLinkedEntities: true, // Activé pour gérer les employés
    hasSecondaryAddresses: false,
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true, // For supplier logo
    hasButtons: true,
  },
  sections: [
    {
      id: SECTION_IDS.SUPPLIER_INFO,
      title: "Informations du fournisseur",
      color: "#ffffff",
      fields: [
        {
          name: "category",
          label: "Catégorie",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "Compagnie aérienne", value: "compagnie_aerienne" },
            { label: "Hôtel", value: "hotel" },
            { label: "Tour opérateur", value: "tour_operateur" },
            { label: "Autre", value: "autre" },
          ],
        },
        {
          name: "legalForm",
          label: "Type de société",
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
          placeholder: "Nom du fournisseur",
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
      color: "#8B5CF6", // Violet theme primary color
    },
    {
      id: SECTION_IDS.COMMERCIAL,
      title: "Suivi commercial du fournisseur",
      color: "#8B5CF6", // Violet theme primary color
    },
    {
      id: "linkedEmployees",
      title: "Employés",
      color: "#ede9fe", // Violet theme secondary color
      defaultFolded: false,
    },
  ],
  messages: {
    success: "Fournisseur enregistré avec succès",
    error: "Erreur lors de l'enregistrement du fournisseur",
  },
};
