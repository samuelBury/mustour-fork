import { z } from "zod";
import { documentSchema, fileSchema } from ".";
import { companySchema } from "./company"; // Réutilisation du schema company

// Schema pour la catégorie de fournisseur (nouveau champ spécifique)
const supplierCategorySchema = z.object({
  category: z
    .string({
      invalid_type_error: "La catégorie doit être une chaîne de caractères",
    })
    .nullish(), // Catégorie optionnelle comme demandé
});

// Schema principal pour Supplier (basé sur Company avec ajout de category)
// On réutilise tous les champs de company et on ajoute seulement la catégorie
export const supplierSchema = companySchema.extend({
  // Ajout du champ category spécifique au supplier
  ...supplierCategorySchema.shape,
});

export type SupplierFormData = z.infer<typeof supplierSchema>;

// Type pour Supplier avec données DB
export type SupplierAndDBData = SupplierFormData & {
  reference: string;
  createdAt: Date;
  updatedAt: Date;
  organizationId: string;
};

// Schema pour action commerciale Supplier (réutilisé de company)
export const commercialActionSupplierSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  lastName: z.string().optional(),
  firstName: z.string().optional(),
  phone: z.string().optional(),
  email: z
    .string()
    .email("L'adresse email n'est pas valide")
    .or(z.literal(""))
    .optional(),
  observation: z.string().optional(),
  date: z.union([z.string(), z.date(), z.null()]).optional(),
  supplierId: z.string().optional(),
  id: z.string().optional(),
});

export type CommercialActionSupplierFormData = z.infer<
  typeof commercialActionSupplierSchema
>;

// Réexport tous les types d'employés depuis company
export {
  employeeSchema,
  linkedEmployeeSchema,
  responsibleEmployeeSchema,
  type EmployeeFormData,
  type LinkedEmployeeFormData,
  type ResponsibleEmployeeFormData,
} from "./company";