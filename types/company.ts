import { z } from "zod";
import { documentSchema, fileSchema } from ".";

// Fonction de transformation pour normaliser les chaînes
function transform(val: string) {
  if (val === null || val === undefined) return undefined;
  if (val === "") return val; // Garder les chaînes vides telles quelles
  return val.toLowerCase().trim();
}

// Schema pour les informations légales
const legalInformationSchema = z.object({
  legalForm: z
    .string({
      invalid_type_error:
        "La forme juridique doit être une chaîne de caractères",
    })
    .nullish(),
  siret: z
    .string({
      invalid_type_error: "Le SIRET doit être une chaîne de caractères",
    })
    .nullish(),
  vatNumber: z
    .string({
      invalid_type_error: "Le numéro TVA doit être une chaîne de caractères",
    })
    .nullish(),
  rcs: z
    .string({
      invalid_type_error: "Le RCS doit être une chaîne de caractères",
    })
    .nullish(),
  apeCode: z
    .string({
      invalid_type_error: "Le code APE doit être une chaîne de caractères",
    })
    .nullish(),
  capital: z.union([z.number(), z.nan()]).optional().nullable(),
  foundingDate: z.union([z.string(), z.date()]).optional().nullable(),
});

// Schema pour les informations de contact
const companyContactSchema = z.object({
  address: z
    .string({
      invalid_type_error: "L'adresse doit être une chaîne de caractères",
    })
    .nullish(),
  postalCode: z
    .string({
      invalid_type_error: "Le code postal doit être une chaîne de caractères",
    })
    .nullish(),
  city: z
    .string({
      invalid_type_error: "La ville doit être une chaîne de caractères",
    })
    .nullish(),
  country: z
    .string({
      invalid_type_error: "Le pays doit être une chaîne de caractères",
    })
    .nullish(),
  phone: z
    .string({
      invalid_type_error: "Le téléphone doit être une chaîne de caractères",
    })
    .nullish(),
  fax: z
    .string({
      invalid_type_error: "Le fax doit être une chaîne de caractères",
    })
    .nullish(),
  email: z
    .string()
    .email("L'adresse email n'est pas valide")
    .or(z.literal(""))
    .nullish(),
});

// Schema pour les informations complémentaires
const additionalInformationSchema = z.object({
  sector: z
    .string({
      invalid_type_error:
        "Le secteur d'activité doit être une chaîne de caractères",
    })
    .nullish(),
  rating: z
    .number({
      invalid_type_error: "La note doit être un nombre",
    })
    .min(0, "La note doit être entre 0 et 5")
    .max(5, "La note doit être entre 0 et 5")
    .default(0),
  description: z
    .string({
      invalid_type_error: "La description doit être une chaîne de caractères",
    })
    .nullish(),
  website: z
    .string()
    .url("L'URL du site web n'est pas valide")
    .or(z.literal(""))
    .nullish(),
});

// Schema pour un employé (équivalent à linkedClientSchema)
export const employeeSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),

  // Informations personnelles
  civility: z
    .string({
      invalid_type_error: "La civilité doit être une chaîne de caractères",
    })
    .optional(),
  firstName: z
    .string({
      invalid_type_error: "Le prénom doit être une chaîne de caractères",
    })
    .min(1, "Le prénom est requis")
    .transform(transform),
  lastName: z
    .string({
      invalid_type_error: "Le nom doit être une chaîne de caractères",
    })
    .min(1, "Le nom est requis")
    .transform(transform),
  photo: z
    .union([
      z.string({
        invalid_type_error: "La photo doit être une chaîne de caractères",
      }),
      fileSchema,
      z.null(),
    ])
    .optional(),
  email: z
    .string()
    .email("L'adresse email n'est pas valide")
    .or(z.literal(""))
    .optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  extension: z.string().optional(),

  // Informations professionnelles dans la société
  position: z
    .string({
      invalid_type_error: "Le poste doit être une chaîne de caractères",
    })
    .optional(),
  department: z
    .string({
      invalid_type_error: "Le département doit être une chaîne de caractères",
    })
    .optional(),
  startDate: z.union([z.string(), z.date()]).optional().nullable(),
  endDate: z.union([z.string(), z.date()]).optional().nullable(),
  isActive: z.boolean().default(true),

  // Notes
  notes: z.string().optional(),

  // Documents
  documents: z.array(documentSchema).optional().default([]),
});

export type EmployeeFormData = z.infer<typeof employeeSchema> & {
  // File upload support (not in schema as Files cannot be validated by Zod)
  photoFile?: File | string | null;
  documentFiles?: (File | string)[];
  documentsToDelete?: string[];
};

// Schema pour un employé lié (utilisé dans LinkedEntitiesList pour Company)
// Inclut les champs minimum requis avec address optionnelle
export const linkedEmployeeSchema = z.object({
  id: z.string().optional(),
  dbId: z.string().optional(),

  // Informations personnelles (requises pour l'affichage)
  civility: z
    .string({
      invalid_type_error: "La civilité doit être une chaîne de caractères",
    })
    .optional(),
  firstName: z
    .string({
      invalid_type_error: "Le prénom doit être une chaîne de caractères",
    })
    .min(1, "Le prénom est requis")
    .transform(transform),
  lastName: z
    .string({
      invalid_type_error: "Le nom doit être une chaîne de caractères",
    })
    .min(1, "Le nom est requis")
    .transform(transform),
  photo: z
    .union([
      z.string({
        invalid_type_error: "La photo doit être une chaîne de caractères",
      }),
      fileSchema,
      z.null(),
    ])
    .optional(),

  // Contact (optionnels pour employés)
  email: z
    .string()
    .email("L'adresse email n'est pas valide")
    .or(z.literal(""))
    .optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  extension: z.string().optional(),

  // Adresse (optionnelle pour employés, contrairement aux clients liés)
  address: z
    .string({
      invalid_type_error: "L'adresse doit être une chaîne de caractères",
    })
    .optional(),
  postalCode: z
    .string({
      invalid_type_error: "Le code postal doit être une chaîne de caractères",
    })
    .optional(),
  city: z
    .string({
      invalid_type_error: "La ville doit être une chaîne de caractères",
    })
    .optional(),
  country: z
    .string({
      invalid_type_error: "Le pays doit être une chaîne de caractères",
    })
    .optional(),

  // Informations professionnelles
  position: z
    .string({
      invalid_type_error: "Le poste doit être une chaîne de caractères",
    })
    .optional(),
  department: z
    .string({
      invalid_type_error: "Le département doit être une chaîne de caractères",
    })
    .optional(),
  relationship: z.string().optional(), // Pour compatibilité avec LinkedEntitiesList
  startDate: z.union([z.string(), z.date()]).optional().nullable(),
  endDate: z.union([z.string(), z.date()]).optional().nullable(),
  isActive: z.boolean().default(true),

  // Champs de référence (optionnels, pour compatibilité)
  prefix: z.string().optional().nullish(),
  fetishNumber: z.number().optional().nullish(),
  year: z.number().optional().nullish(),
  startNumber: z.number().optional().nullish(),
  familyNumber: z.number().optional().nullish(),

  // Notes et documents
  notes: z.string().optional(),
  documents: z.array(documentSchema).optional().default([]),
});

export type LinkedEmployeeFormData = z.infer<typeof linkedEmployeeSchema>;

// Schema principal pour Company
export const companySchema = z.object({
  id: z.string().optional(),

  // Informations de base
  name: z
    .string({
      invalid_type_error:
        "La raison sociale doit être une chaîne de caractères",
    })
    .min(1, "La raison sociale est requise")
    .transform(transform),
  photo: z
    .union([
      z.string({
        invalid_type_error: "La photo doit être une chaîne de caractères",
      }),
      fileSchema,
      z.null(),
    ])
    .optional(),

  // Informations légales
  ...legalInformationSchema.shape,

  // Informations de contact
  ...companyContactSchema.shape,

  // Informations complémentaires
  ...additionalInformationSchema.shape,

  // Relations
  documents: z.array(documentSchema).optional().default([]),
  employees: z.array(employeeSchema).optional().default([]),
});

export type CompanyFormData = z.infer<typeof companySchema>;

// Type pour Company avec données DB
export type CompanyAndDBData = CompanyFormData & {
  reference: string;
  createdAt: Date;
  updatedAt: Date;
  organizationId: string;
};

// Schema pour lier un client à une société
export const companyClientLinkSchema = z.object({
  clientId: z.string().min(1, "Le client est requis"),
  companyId: z.string().min(1, "La société est requise"),
  relationshipType: z.string().optional(),
  notes: z.string().optional(),
  startDate: z.union([z.string(), z.date()]).optional(),
  endDate: z.union([z.string(), z.date()]).optional().nullable(),
  isActive: z.boolean().default(true),
});

export type CompanyClientLinkFormData = z.infer<typeof companyClientLinkSchema>;

// Schema pour action commerciale Company (réutilisé de client)
export const commercialActionCompanySchema = z.object({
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
  companyId: z.string().optional(),
  id: z.string().optional(),
});

export type CommercialActionCompanyFormData = z.infer<
  typeof commercialActionCompanySchema
>;
