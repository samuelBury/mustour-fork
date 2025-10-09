import { z } from "zod";
import {
  EntitySheetConfig,
  commonFieldSchemas,
  transformStringField,
} from "./types";
import { documentSchema, fileSchema } from "@/types";

const supplierInfoSchema = z.object({
  supplierName: z
    .string()
    .min(2, "Le nom du fournisseur doit contenir au moins 2 caractères")
    .transform(transformStringField),
  supplierCode: z.string().optional(), // Internal supplier code
  category: z.string().min(1, "La catégorie est requise"),
  subcategory: z.string().optional(),
  serviceTypes: z.array(z.string()).optional().default([]),
  siret: z.string().optional(),
  vatNumber: z.string().optional(),
  registrationNumber: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  description: z.string().optional(),
  logo: z.union([z.string(), fileSchema, z.null()]).optional(),
});

const paymentTermsSchema = z.object({
  paymentDelay: z.number().optional(), // Days
  paymentMethod: z.string().optional(),
  bankAccount: z.string().optional(),
  iban: z.string().optional(),
  bic: z.string().optional(),
  currency: z.string().default("EUR"),
  creditLimit: z.number().optional(),
  discountRate: z.number().optional(), // Percentage
});

const certificationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Le nom de la certification est requis"),
  issuedBy: z.string().optional(),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
  document: z.string().optional(), // URL or file reference
});

const contactSchema = z.object({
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
  phone: commonFieldSchemas.phone,
  fax: z.string().optional(),
  email: commonFieldSchemas.email,
  contactPerson: z.string().optional(),
  contactPosition: z.string().optional(),
  contactPhone: commonFieldSchemas.phone,
  contactEmail: commonFieldSchemas.email,
});

export const supplierSchema = z.object({
  id: z.string().optional(),
  ...supplierInfoSchema.shape,
  ...contactSchema.shape,
  ...paymentTermsSchema.shape,
  certifications: z.array(certificationSchema).optional().default([]),
  documents: z.array(documentSchema).optional().default([]),
  rating: z.number().min(0).max(5).optional(),
  info: z.string().optional(),
  isActive: z.boolean().default(true),
  contractStartDate: z.string().optional(),
  contractEndDate: z.string().optional(),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;
export type CertificationFormData = z.infer<typeof certificationSchema>;

export const supplierConfig: EntitySheetConfig = {
  entityType: "supplier",
  entityLabel: "Fournisseur",
  schema: supplierSchema,
  apiEndpoint: "/api/supplier",
  features: {
    hasLinkedEntities: false,
    hasSecondaryAddresses: false, // Suppliers typically have one address
    hasCommercial: true,
    hasDocuments: true,
    hasRating: true,
    hasPhoto: true, // For supplier logo
  },
  sections: [
    {
      id: "supplierInfo",
      title: "Informations du fournisseur",
      color: "#ffffff",
      fields: [
        {
          name: "supplierName",
          label: "Nom du fournisseur",
          type: "text",
          required: true,
          placeholder: "Nom du fournisseur",
        },
        {
          name: "supplierCode",
          label: "Code fournisseur",
          type: "text",
          placeholder: "SUPP-001",
        },
        {
          name: "category",
          label: "Catégorie",
          type: "select",
          required: true,
          options: [
            { label: "Sélectionner", value: "" },
            { label: "Hébergement", value: "ACCOMMODATION" },
            { label: "Transport", value: "TRANSPORT" },
            { label: "Activités", value: "ACTIVITIES" },
            { label: "Restauration", value: "CATERING" },
            { label: "Services", value: "SERVICES" },
            { label: "Assurance", value: "INSURANCE" },
            { label: "Autre", value: "OTHER" },
          ],
        },
        {
          name: "subcategory",
          label: "Sous-catégorie",
          type: "text",
          placeholder: "Ex: Hôtels 4 étoiles",
          dependsOn: "category",
          showWhen: (category) => category !== "",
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
          name: "isActive",
          label: "Fournisseur actif",
          type: "select",
          options: [
            { label: "Actif", value: "true" },
            { label: "Inactif", value: "false" },
          ],
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
      ],
    },
    {
      id: "contact",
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
          name: "email",
          label: "Email",
          type: "email",
          placeholder: "contact@fournisseur.com",
        },
        {
          name: "contactPerson",
          label: "Personne de contact",
          type: "text",
          placeholder: "Nom du contact",
        },
        {
          name: "contactPosition",
          label: "Fonction",
          type: "text",
          placeholder: "Commercial",
        },
        {
          name: "contactPhone",
          label: "Tél. contact",
          type: "phone",
          placeholder: "Téléphone du contact",
        },
        {
          name: "contactEmail",
          label: "Email contact",
          type: "email",
          placeholder: "email@contact.com",
        },
      ],
    },
    {
      id: "paymentTerms",
      title: "Conditions de paiement",
      color: "#d8d7c3",
      fields: [
        {
          name: "paymentDelay",
          label: "Délai de paiement (jours)",
          type: "number",
          placeholder: "30",
        },
        {
          name: "paymentMethod",
          label: "Mode de paiement",
          type: "select",
          options: [
            { label: "Sélectionner", value: "" },
            { label: "Virement", value: "TRANSFER" },
            { label: "Chèque", value: "CHECK" },
            { label: "Carte bancaire", value: "CARD" },
            { label: "Prélèvement", value: "DEBIT" },
            { label: "Espèces", value: "CASH" },
          ],
        },
        {
          name: "iban",
          label: "IBAN",
          type: "text",
          placeholder: "FR76 XXXX XXXX XXXX XXXX XXXX XXX",
        },
        {
          name: "bic",
          label: "BIC",
          type: "text",
          placeholder: "XXXXXXXX",
        },
        {
          name: "currency",
          label: "Devise",
          type: "select",
          options: [
            { label: "EUR", value: "EUR" },
            { label: "USD", value: "USD" },
            { label: "GBP", value: "GBP" },
            { label: "CHF", value: "CHF" },
          ],
        },
        {
          name: "creditLimit",
          label: "Limite de crédit",
          type: "number",
          placeholder: "10000",
        },
        {
          name: "discountRate",
          label: "Taux de remise (%)",
          type: "number",
          placeholder: "5",
        },
      ],
    },
    {
      id: "certifications",
      title: "Certifications",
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
    success: "Fournisseur enregistré avec succès",
    error: "Erreur lors de l'enregistrement du fournisseur",
  },
};
