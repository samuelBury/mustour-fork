import { z } from "zod";

export const ageTypeSchema = z
  .object({
    id: z.string().optional(),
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
  })
  .refine((data) => data.minAge <= data.maxAge, {
    message: "L'âge minimum doit être inférieur ou égal à l'âge maximum",
    path: ["minAge"],
  });

export type AgeTypeFormData = z.infer<typeof ageTypeSchema>;

export type AgeTypeWithDbId = AgeTypeFormData & { dbId: string };

export interface AgeTypeData {
  id?: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive?: boolean;
}
