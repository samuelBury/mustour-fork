import { z } from "zod";

export interface AgeTypeData {
  id?: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive?: boolean;
}

// Types de client prédéfinis
export const CLIENT_TYPE_OPTIONS = [
  "adulte",
  "enfant",
  "adolescent",
  "bébé",
  "autre",
] as const;

export type ClientTypeOption = (typeof CLIENT_TYPE_OPTIONS)[number];

export const ageTypeSchema = z
  .object({
    id: z.string().optional(),
    baseType: z.enum(CLIENT_TYPE_OPTIONS),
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
  })
  .refine((data) => data.minAge <= data.maxAge, {
    message: "L'âge minimum doit être inférieur ou égal à l'âge maximum",
    path: ["minAge"],
  });

export type AgeTypeFormData = z.infer<typeof ageTypeSchema>;

export type AgeTypeWithDbId = AgeTypeFormData & { dbId: string };
