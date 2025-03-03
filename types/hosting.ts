import { z } from "zod";

export const hostingTypeOptions = [
  "HOTEL",
  "RESORT",
  "HOLYDAY_VILLAGE",
] as const;

export type HostingType = (typeof hostingTypeOptions)[number];

const createNumberSchema = (errorMessage: string) => {
  return z
    .union([z.number(), z.string()])
    .transform((val) => (val === "" ? null : Number(val)))
    .refine((val) => val === null || typeof val === "number", {
      message: errorMessage,
    })
    .nullable();
};

export const generalInfosSchema = z.object({
  numberOfRooms: createNumberSchema(
    "Le nombre de chambres doit être un nombre"
  ),
  numberOfBeds: createNumberSchema("Le nombre de lits doit être un nombre"),
  numberOfMaxPeople: createNumberSchema(
    "Le nombre de personnes maximum doit être un nombre"
  ),
  numberOfBabyBeds: createNumberSchema(
    "Le nombre de lits pour bébés doit être un nombre"
  ),
});

export const keyValueSchema = z
  .array(
    z
      .object({
        key: z.string(),
        value: z.string(),
        dbId: z.string().optional(),
        id: z.string().optional(),
        toDelete: z.boolean().optional(),
      })
      .refine((data) => data.key.trim() === "" || data.value.trim() !== "", {
        message: "La valeur est requise si la clé est renseignée",
        path: ["value"],
      })
  )
  .superRefine((items, ctx) => {
    const keys = new Set();
    items.forEach((item, index) => {
      if (keys.has(item.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `La clé "${item.key}" est en double.`,
          path: [index, "key"],
        });
      }
      keys.add(item.key);
    });
  });

export type KeyValue = z.infer<typeof keyValueSchema>;

export const distanceSchema = z.array(
  z.object({
    id: z.string().optional(),
    dbId: z.string().optional(),
    place: z.string().min(1, "Le lieu est requis"),
    distance: z.string().min(1, "La distance est requise"),
    hours: z.string().min(1, "L'heure est requise"),
    minutes: z.string().min(1, "Les minutes sont requises"),
    toDelete: z.boolean().optional(),
  })
);

export type Distance = z.infer<typeof distanceSchema>;

export type GeneralInfosFormData = z.infer<typeof generalInfosSchema>;

export const hostingSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Le nom est requis"),
  address: z.string().min(1, "L'adresse est requise"),
  city: z.string().min(1, "La ville est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  region: z.string().min(1, "La région est requise"),
  country: z.string().min(1, "Le pays est requis"),
  latitude: z.union([z.number(), z.null()]).optional(),
  longitude: z.union([z.number(), z.null()]).optional(),
  phone1: z.string().optional(),
  phone2: z.string().optional(),
  fax: z.string().optional(),
  website: z.string().optional(),
  stars: z.string(),
  company: z.string().optional(),
  contact: z.string().optional(),
  responsible: z.string().optional(),
  exchangeRate: z.string().optional(),
  typeOfPlace: z.string().optional(),
  hostingType: z.enum(hostingTypeOptions),
  photo: z.union([z.string(), z.instanceof(File), z.null()]).optional(),
  deletePhoto: z.boolean().optional(),
  organizationId: z.string().optional(),
  ...generalInfosSchema.shape,
  variousInfos: keyValueSchema.optional().default([]),
  distances: distanceSchema.optional().default([]),
});

export type HostingFormData = z.infer<typeof hostingSchema>;
