import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const contactInformationSchema = z.object({
  phone: z
    .string({
      invalid_type_error:
        "Le numéro de téléphone doit être une chaîne de caractères",
    })
    .optional(),
  homePhone: z
    .string({
      invalid_type_error:
        "Le numéro de téléphone domicile doit être une chaîne de caractères",
    })
    .optional(),
  officePhone: z
    .string({
      invalid_type_error:
        "Le numéro de téléphone bureau doit être une chaîne de caractères",
    })
    .optional(),
  email: z
    .string({
      invalid_type_error: "L'email doit être une chaîne de caractères",
    })
    .email("L'adresse email n'est pas valide")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.toLowerCase() : "")),
  fax: z
    .string({ invalid_type_error: "Le fax doit être une chaîne de caractères" })
    .optional(),
  address: z
    .string({
      invalid_type_error: "L'adresse doit être une chaîne de caractères",
    })
    .min(1, "L'adresse est requise")
    .transform((val) => (val ? val.toLowerCase() : "")),
  postalCode: z
    .string({
      invalid_type_error: "Le code postal doit être une chaîne de caractères",
    })
    .min(1, "Le code postal est requis"),
  city: z
    .string({
      invalid_type_error: "La ville doit être une chaîne de caractères",
    })
    .min(1, "La ville est requise")
    .transform((val) => (val ? val.toLowerCase() : "")),
  country: z
    .string({
      invalid_type_error: "Le pays doit être une chaîne de caractères",
    })
    .min(1, "Le pays est requis"),
});

const personalInformationSchema = z.object({
  civility: z
    .string({
      invalid_type_error: "La civilité doit être une chaîne de caractères",
    })
    .optional(),
  firstName: z
    .string({
      invalid_type_error: "Le prénom doit être une chaîne de caractères",
    })
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .transform((val) => val.toLowerCase()),
  lastName: z
    .string({ invalid_type_error: "Le nom doit être une chaîne de caractères" })
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .transform((val) => val.toLowerCase()),
  birthDate: z
    .string({
      invalid_type_error:
        "La date de naissance doit être une chaîne de caractères",
    })
    .optional()
    .or(z.literal("")),
  birthPlace: z
    .string({
      invalid_type_error:
        "Le lieu de naissance doit être une chaîne de caractères",
    })
    .min(1, "Le lieu de naissance est requis")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.toLowerCase() : "")),
  nationality: z
    .string({
      invalid_type_error: "La nationalité doit être une chaîne de caractères",
    })
    .min(1, "La nationalité est requise")
    .optional()
    .or(z.literal("")),
  profession: z
    .string({
      invalid_type_error: "La profession doit être une chaîne de caractères",
    })
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.toLowerCase() : "")),
  rating: z
    .number({
      invalid_type_error: "La note doit être un nombre",
      required_error: "La note est requise",
    })
    .min(0, "La note doit être supérieure ou égale à 0")
    .max(5, "La note doit être inférieure ou égale à 5")
    .optional(),
  info: z
    .string({
      invalid_type_error:
        "Les informations doivent être une chaîne de caractères",
    })
    .optional(),
  age: z.preprocess(
    (val) => {
      if (val === "" || val === null || val === undefined) return undefined;
      const num = Number(val);
      return isNaN(num) ? undefined : num;
    },
    z
      .number({
        invalid_type_error: "L'âge doit être un nombre",
        required_error: "L'âge est requis",
      })
      .min(0, "L'âge doit être un nombre positif")
      .optional()
  ),
  photo: z
    .string({
      invalid_type_error: "La photo doit être une chaîne de caractères",
    })
    .optional(),
});

export const secondaryAddressSchema = z.object({
  id: z
    .string({
      invalid_type_error: "L'identifiant doit être une chaîne de caractères",
    })
    .optional(),
  address: z
    .string({
      invalid_type_error:
        "L'adresse secondaire doit être une chaîne de caractères",
    })
    .min(1, "L'adresse secondaire est requise")
    .transform((val) => val.toLowerCase()),
  postalCode: z
    .string({
      invalid_type_error:
        "Le code postal secondaire doit être une chaîne de caractères",
    })
    .min(1, "Le code postal secondaire est requis"),
  city: z
    .string({
      invalid_type_error:
        "La ville secondaire doit être une chaîne de caractères",
    })
    .min(1, "La ville secondaire est requise")
    .transform((val) => val.toLowerCase()),
  country: z
    .string({
      invalid_type_error:
        "Le pays secondaire doit être une chaîne de caractères",
    })
    .min(1, "Le pays secondaire est requis"),
  phone: z
    .string({
      invalid_type_error:
        "Le téléphone secondaire doit être une chaîne de caractères",
    })
    .optional()
    .or(z.literal("")),
  officePhone: z
    .string({
      invalid_type_error:
        "Le téléphone bureau secondaire doit être une chaîne de caractères",
    })
    .optional()
    .or(z.literal("")),
  email: z
    .string({
      invalid_type_error:
        "L'email secondaire doit être une chaîne de caractères",
    })
    .email("L'adresse email secondaire n'est pas valide")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.toLowerCase() : "")),
  fax: z
    .string({
      invalid_type_error:
        "Le fax secondaire doit être une chaîne de caractères",
    })
    .optional()
    .or(z.literal("")),
  dbId: z
    .string({
      invalid_type_error:
        "L'identifiant de base de données doit être une chaîne de caractères",
    })
    .optional(),
});

/** Schéma pour un client adjoint */
export const linkedClientSchema = z.object({
  id: z
    .string({
      invalid_type_error: "L'identifiant doit être une chaîne de caractères",
    })
    .optional()
    .default(uuidv4()),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  dbId: z
    .string({
      invalid_type_error:
        "L'identifiant de base de données doit être une chaîne de caractères",
    })
    .optional(),
  isActive: z
    .boolean({
      invalid_type_error: "Le statut actif doit être un booléen",
      required_error: "Le statut actif est requis",
    })
    .optional()
    .default(true),
  relationship: z
    .string({
      invalid_type_error: "La relation doit être une chaîne de caractères",
    })
    .min(1, "Le type de relation est requis"),
});

export type LinkedClientFormData = z.infer<typeof linkedClientSchema>;

/** Schéma pour le formulaire global client */
export const clientSchema = z.object({
  id: z
    .string({
      invalid_type_error: "L'identifiant doit être une chaîne de caractères",
    })
    .optional(),
  ...personalInformationSchema.shape,
  ...contactInformationSchema.shape,
  company: z
    .string({
      invalid_type_error: "L'entreprise doit être une chaîne de caractères",
    })
    .optional(),

  secondaryAddresses: z
    .array(secondaryAddressSchema, {
      invalid_type_error: "Les adresses secondaires doivent être un tableau",
    })
    .optional()
    .default([]),
  linkedClients: z
    .array(linkedClientSchema, {
      invalid_type_error: "Les clients liés doivent être un tableau",
    })
    .optional()
    .default([]),
});

export type SecondaryAddress = z.infer<typeof secondaryAddressSchema>;
export type ClientFormData = z.infer<typeof clientSchema>;
