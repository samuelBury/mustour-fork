import { z } from "zod";

export type AgeUnit = "YEARS" | "MONTHS";

export interface AgeTypeData {
  id?: string;
  label: string;
  minAge: number;
  maxAge: number;
  ageUnit?: AgeUnit;
  isActive?: boolean;
  isGlobalForHostings?: boolean;
  isGlobalForFlights?: boolean;
  iconPath?: string; // Changé de iconClass à iconPath
  outsideParentRoom?: boolean;
  isSingleRoom?: boolean;
  maxAgeDeltaInMonths?: number;
}

// Types de client prédéfinis
export const CLIENT_TYPE_OPTIONS = [
  "adulte",
  "enfant",
  "adolescent",
  "bébé",
  "autre",
] as const;

// Options d'icônes disponibles (chemins SVG sans le préfixe public)
export const ICON_OPTIONS = [
  { value: "/svgs/icons/adult.svg", label: "Adulte" },
  { value: "/svgs/icons/child.svg", label: "Enfant" },
  { value: "/svgs/icons/baby.svg", label: "Bébé" },
];

// Types qui peuvent utiliser l'option "chambre des parents"
export const PARENT_ROOM_TYPES = ["enfant", "adolescent"] as const;

export type ClientTypeOption = (typeof CLIENT_TYPE_OPTIONS)[number];

// Type acceptant soit une string literal de CLIENT_TYPE_OPTIONS, soit une string générique
export type BaseType = ClientTypeOption | string;

export const ageTypeSchema = z
  .object({
    id: z.string().optional(),
    baseType: z.string(), // Accepter n'importe quelle string, plus souple pour la conversion
    label: z.string().min(1, "Le libellé est requis"),
    minAge: z.coerce
      .number()
      .int()
      .min(0, "L'âge minimum doit être supérieur ou égal à 0"),
    maxAge: z.coerce
      .number()
      .int()
      .min(0, "L'âge maximum doit être supérieur ou égal à 0"),
    ageUnit: z.enum(["YEARS", "MONTHS"]).default("YEARS"),
    isActive: z.boolean().default(true),
    isGlobalForHostings: z.boolean().default(false),
    isGlobalForFlights: z.boolean().default(false),
    includeAgeRange: z.boolean().default(false),
    iconPath: z.string().optional(), // Changé de iconClass à iconPath
    outsideParentRoom: z.boolean().optional(),
    isSingleRoom: z
      .union([z.boolean(), z.string()])
      .transform((val) => {
        if (typeof val === "string") {
          return val === "true";
        }
        return val;
      })
      .optional(),
    maxAgeDeltaInMonths: z.coerce
      .number()
      .int()
      .min(0, "Le delta doit être positif ou nul")
      .optional()
      .nullable(),
  })
  .refine((data) => data.minAge <= data.maxAge, {
    message: "L'âge minimum doit être inférieur ou égal à l'âge maximum",
    path: ["minAge"],
  });

export type AgeTypeFormData = z.infer<typeof ageTypeSchema>;

export type AgeTypeWithDbId = AgeTypeFormData & { dbId: string };
