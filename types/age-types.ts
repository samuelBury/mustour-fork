import { z } from "zod";

export interface AgeTypeData {
  id?: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive?: boolean;
  iconClass?: string;
  outsideParentRoom?: boolean;
}

// Types de client prédéfinis
export const CLIENT_TYPE_OPTIONS = [
  "adulte",
  "enfant",
  "adolescent",
  "bébé",
  "autre",
] as const;

// Options d'icônes disponibles
export const ICON_OPTIONS = [
  { value: "fa-solid fa-user-tie", label: "Adulte" },
  { value: "fa-solid fa-children", label: "Enfant" },
  { value: "fa-solid fa-baby", label: "Bébé" },
  { value: "fa-solid fa-child", label: "Adolescent" },
] as const;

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
    isActive: z.boolean().default(true),
    includeAgeRange: z.boolean().default(false),
    iconClass: z.string().optional(),
    outsideParentRoom: z.boolean().optional(),
  })
  .refine((data) => data.minAge <= data.maxAge, {
    message: "L'âge minimum doit être inférieur ou égal à l'âge maximum",
    path: ["minAge"],
  });

export type AgeTypeFormData = z.infer<typeof ageTypeSchema>;

export type AgeTypeWithDbId = AgeTypeFormData & { dbId: string };
