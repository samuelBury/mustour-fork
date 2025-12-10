import { z } from "zod";
import { createOptionalNumberFromString, fileSchema, FileType } from ".";
import { PricingType } from "@prisma/client";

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
    lat: createOptionalNumberFromString(),
    lng: createOptionalNumberFromString(),
    toDelete: z.boolean().optional(),
  })
);

export type Distance = z.infer<typeof distanceSchema>;

export const activitySchema = z.array(
  z.object({
    id: z.string().optional(),
    dbId: z.string().optional(),
    name: z.string().min(1, "Le nom de l'activité est requis"),
    description: z.string().optional().nullable(),
    category: z.enum(["inside", "outside"], {
      required_error: "La catégorie est requise",
    }),
    distanceKm: z.string().optional().nullable(),
    durationMinutes: z.string().optional().nullable(),
    lat: z.number().optional().nullable(),
    lng: z.number().optional().nullable(),
    toDelete: z.boolean().optional(),
  })
);

export type Activity = z.infer<typeof activitySchema>;

export const restaurantSchema = z.array(
  z.object({
    id: z.string().optional(),
    dbId: z.string().optional(),
    name: z.string().min(1, "Le nom du restaurant est requis"),
    description: z.string().optional().nullable(),
    numberOfRooms: z.string().optional().nullable(),
    numberOfPersons: z.string().optional().nullable(),
    rooms: z
      .array(
        z.object({
          id: z.string().optional(),
          name: z.string().min(1, "Le nom de la salle est requis"),
          toDelete: z.boolean().optional(),
          dbId: z.string().optional(),
        })
      )
      .optional()
      .default([]),
    toDelete: z.boolean().optional(),
  })
);

export type Restaurant = z.infer<typeof restaurantSchema>;

export const salleSchema = z
  .array(
    z.object({
      id: z.string().optional(),
      dbId: z.string().optional(),
      name: z.string().min(1, "Le nom de la salle est requis"),
      description: z.string().optional().nullable(),
      toDelete: z.boolean().optional(),
    })
  )
  .superRefine((salles, ctx) => {
    const seenSalles = new Map();
    salles.forEach((salle, index) => {
      if (salle.toDelete) return;

      const key = salle.name.toLowerCase();
      if (seenSalles.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `La salle "${salle.name}" existe déjà.`,
          path: [index, "name"],
        });
      } else {
        seenSalles.set(key, index);
      }
    });
  });

export type Salle = z.infer<typeof salleSchema>;

export type GeneralInfosFormData = z.infer<typeof generalInfosSchema>;

export const personnelSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  role: z.string().min(1, "Le rôle est requis"),
  email: z
    .union([z.string().email("Email invalide"), z.literal(""), z.null()])
    .optional()
    .nullable(),
  phone: z
    .string()
    .regex(
      /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
      "Numéro de téléphone invalide"
    )
    .optional()
    .or(z.literal(""))
    .nullable(),
  id: z.string().optional(),
  dbId: z.string().optional(),
  toDelete: z.boolean().optional().nullable(),
});

export type Personnel = z.infer<typeof personnelSchema>;

const personnelArraySchema = z.preprocess((data) => {
  if (!Array.isArray(data)) return [];
  // Filtrer les éléments vides (sans nom ou nom vide)
  return data
    .filter((item: Personnel) => {
      return (
        item && typeof item === "object" && item.name && item.name.trim() !== ""
      );
    })
    .map((item: Personnel) => ({
      ...item,
      toDelete:
        (item.toDelete as unknown as string) === "true"
          ? true
          : (item.toDelete as unknown as string) === "false"
          ? false
          : Boolean(item.toDelete),
    }));
}, z.array(personnelSchema));

export const hostingSchema = z.object({
  id: z.string().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  title: z.string().min(1, "Le nom est requis"),
  address: z.string().min(1, "L'adresse est requise"),
  city: z.string().min(1, "La ville est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  region: z.string().min(1, "La région est requise"),
  country: z.string().min(1, "Le pays est requis"),
  email: z
    .union([z.string().email("Email invalide"), z.literal(""), z.null()])
    .optional(),
  latitude: z.union([z.number(), z.null()]).optional(),
  longitude: z.union([z.number(), z.null()]).optional(),
  phone1: z.string().optional(),
  phone2: z.string().optional(),
  fax: z.string().optional(),
  website: z.string().optional(),
  stars: z.string(),
  supplierId: z.string().optional(),
  contact: z.string().optional().nullable(),
  contactName: z.string().optional().nullable(),
  responsible: z.string().optional().nullable(),
  exchangeRate: z.string().optional().nullable(),
  typeOfPlace: z.string().optional().nullable(),
  hostingType: z.enum(hostingTypeOptions),
  tripId: z.string().optional().nullable(),
  photo: z.union([z.string(), fileSchema, z.null()]).optional(),
  parking: z.boolean().optional(),
  deletePhoto: z.boolean().optional(),
  organizationId: z.string().optional(),
  ...generalInfosSchema.shape,
  variousInfos: keyValueSchema.optional().default([]),
  distances: distanceSchema.optional().default([]),
  activities: activitySchema.optional().default([]),
  restaurants: restaurantSchema.optional().default([]),
  salles: salleSchema.optional().default([]),
  personnel: personnelArraySchema.optional().default([]),
});

export type HostingFormData = z.infer<typeof hostingSchema>;

export const sideSchema = z.object({
  type: z.enum(["suivis", "pair", "impair"], {
    required_error: "Le type de numérotation est obligatoire.",
  }),
  from: createNumberSchema("Le numéro de départ doit être un nombre"),
  to: createNumberSchema("Le numéro de fin doit être un nombre"),
  view: z.string().optional(),
  side: z.enum(["droit", "gauche", "rien"], {
    required_error: "Le côté est obligatoire.",
  }),
});

export type SideSchema = z.infer<typeof sideSchema>;

const CommunicatingRoomsSchema = z.array(
  z.array(createNumberSchema("Le numéro de chambre doit être un nombre"))
);

export const corridorSchema = z.object({
  sides: z.array(sideSchema).max(2, {
    message: "Un couloir ne peut avoir que deux côtés (gauche et droit).",
  }),
  communicatingRooms: CommunicatingRoomsSchema,
});

export const floorSchema = z.object({
  number: createNumberSchema("Le numéro de l'étage doit être un nombre"),
  name: z.string().optional(),
  totalRooms: createNumberSchema(
    "Le nombre total de chambres doit être un nombre"
  ).optional(),
  totalCorridors: createNumberSchema(
    "Le nombre total de couloirs doit être un nombre"
  ).optional(),
  corridors: z.array(corridorSchema),
});

const photoSchema = z.object({
  file: z.union([fileSchema, z.string(), z.null()]),
  description: z.string().optional(),
  id: z.string().optional(),
  dbId: z.string().optional(),
  toDelete: z.boolean().optional(),
});

export const photosSchema = z.array(photoSchema);

export type PhotoProps = z.infer<typeof photoSchema>;

export const bedSchema = z.object({
  bedType: z.string(),
  bedCount: createNumberSchema("Le nombre de lits doit être un nombre"),
  adultCount: createNumberSchema("Le nombre d'adultes doit être un nombre"),
  childCount: createNumberSchema("Le nombre d'enfants doit être un nombre"),
});

const optionSchema = z.object({
  label: z.string(),
});

const supplyEquipmentSchema = z.object({
  label: z.string(),
});

const equipementOptionSchema = z.object({
  name: z.string(),
  value: z.string(),
});

export const roomSectionSchema = z
  .object({
    id: z.string().optional(),
    dbId: z.string().optional(),
    sectionType: z.string().nullable(), // Nouveau champ pour les types personnalisés
    view: z.string().optional(),
    regularBeds: z.array(bedSchema).optional().default([]),
    extraBeds: z.array(bedSchema).optional().default([]),
    toDelete: z.boolean().optional(),
  })
  .transform((data) => ({
    ...data,
    // Filtrer les lits vides des sections
    regularBeds: data.regularBeds?.filter((bed) => bed.bedType) || [],
    extraBeds: data.extraBeds?.filter((bed) => bed.bedType) || [],
  }));

export const roomTypeSchema = z
  .object({
    id: z.string().optional(),
    dbId: z.string().optional(),
    hostingId: z.string().optional(),
    name: z.string().optional(),
    type: z.string().optional(),
    totalRooms: createNumberSchema("Le nombre de chambres doit être un nombre"),
    numberOfRoomsAllocatedBuilding: createNumberSchema(
      "Le nombre de chambres assignées au bâtiment doit être un nombre"
    ).optional(),
    allocatedRooms: createNumberSchema(
      "Le nombre de chambres allouées doit être un nombre"
    ).optional(),
    leftRoomsToAssign: createNumberSchema(
      "Le nombre de chambres restantes à assigner doit être un nombre"
    ).optional(),
    size: createNumberSchema("La taille doit être un nombre"),
    cleaningTimeStart: z.string().optional(),
    cleaningTimeEnd: z.string().optional(),
    maxOccupancy: createNumberSchema(
      "Le nombre maximum d'occupants doit être un nombre"
    ),
    adults: createNumberSchema("Le nombre d'adultes doit être un nombre"),
    children: createNumberSchema("Le nombre d'enfants doit être un nombre"),
    infants: createNumberSchema("Le nombre de bébés doit être un nombre"),
    arrivalTime: z.string().optional(),
    minStay: createNumberSchema(
      "Le nombre minimum de nuits doit être un nombre"
    ),
    maxStay: createNumberSchema(
      "Le nombre maximum de nuits doit être un nombre"
    ),
    departureTime: z.string().optional(),
    description: z.string().optional(),
    price: createNumberSchema("Le prix doit être un nombre").optional(),
    capacity: createNumberSchema("La capacité doit être un nombre").optional(),
    photo: z.union([z.string(), fileSchema, z.null()]).optional(),
    deletePhoto: z.boolean().optional(),
    roomPlanPhoto: z.union([z.string(), fileSchema, z.null()]).optional(),
    deleteRoomPlanPhoto: z.boolean().optional(),
    toDelete: z.boolean().optional(),
    photos: photosSchema.optional().default([]),
    regularBeds: z.array(bedSchema).optional().default([]),
    extraBeds: z.array(bedSchema).optional().default([]),
    equipmentOptions: z.record(z.boolean()).optional(),
    equipementOptionValues: z
      .array(equipementOptionSchema)
      .optional()
      .default([]),
    babyBed: z.boolean().optional(),
    options: z.array(optionSchema).optional().default([]),
    supplyEquipment: z.array(supplyEquipmentSchema).optional().default([]),
    sections: z.array(roomSectionSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    // Vérification de l'unicité des `bedType` dans `regularBeds`
    const seenRegularBeds = new Map();
    data.regularBeds?.forEach((bed, index) => {
      if (seenRegularBeds.has(bed.bedType)) {
        ctx.addIssue({
          code: "custom",
          message: "Ce type de lit est déjà sélectionné.",
          path: ["regularBeds", index, "bedType"],
        });
      } else {
        seenRegularBeds.set(bed.bedType, index);
      }
    });

    // Vérification de l'unicité des `bedType` dans `extraBeds`
    const seenExtraBeds = new Map();
    data.extraBeds?.forEach((bed, index) => {
      if (seenExtraBeds.has(bed.bedType)) {
        ctx.addIssue({
          code: "custom",
          message: "Ce type de lit est déjà sélectionné.",
          path: ["extraBeds", index, "bedType"],
        });
      } else {
        seenExtraBeds.set(bed.bedType, index);
      }
    });

    // Vérification de l'unicité des `label` dans `options`
    const seenOptions = new Map();
    data.options?.forEach((option, index) => {
      if (seenOptions.has(option.label)) {
        ctx.addIssue({
          code: "custom",
          message: "Cette option est déjà sélectionnée.",
          path: ["options", index, "label"],
        });
      } else {
        seenOptions.set(option.label, index);
      }
    });

    // Vérification de l'unicité des `label` dans `supplyEquipment`
    const seenSupplyEquipment = new Map();
    data.supplyEquipment?.forEach((equipment, index) => {
      if (seenSupplyEquipment.has(equipment.label)) {
        ctx.addIssue({
          code: "custom",
          message: "Cet équipement est déjà sélectionné.",
          path: ["supplyEquipment", index, "label"],
        });
      } else {
        seenSupplyEquipment.set(equipment.label, index);
      }
    });
  });

export type RoomTypeFormData = z.infer<typeof roomTypeSchema>;
export type RoomSection = z.infer<typeof roomSectionSchema>;

export const buildingSchema = z
  .object({
    name: z.string().optional(),
    number: createNumberSchema(
      "Le numéro du bâtiment doit être un nombre"
    ).optional(),
    type: z.string().optional(),
    totalRooms: createNumberSchema(
      "Le nombre total de chambres doit être un nombre"
    ),
    totalFloors: createNumberSchema(
      "Le nombre total d'étages doit être un nombre"
    ),
    floors: z.array(floorSchema),
  })
  .refine((data) => data.name || data.number, {
    message: "Le bâtiment doit avoir soit un nom, soit un numéro.",
    path: ["name", "number"],
  });

export const planSchema = z.object({
  building: buildingSchema,
  numberOfBuildings: createNumberSchema(
    "Le nombre de bâtiments doit être un nombre"
  ).optional(),
});

export type PlanFormData = z.infer<typeof planSchema>;

export interface FileData {
  file: FileType | string | null;
  description?: string;
  id?: string;
  dbId?: string;
  toDelete?: boolean;
  isNew?: boolean;
}

export interface RoomTypeServiceInput {
  formData: RoomTypeFormData;
  roomPhoto: FileType | string | null;
  roomPlanPhoto: FileType | string | null;
  photos: FileData[];
  hostingId: string;
  userId: string;
}

export interface GroupedSettings {
  bedTypes: { label: string; value: string }[];
  extraBedTypes: { label: string; value: string }[];
  roomTypes: { label: string; value: string }[];
  options: { label: string; value: string }[];
  supplyEquipment: { label: string; value: string }[];
  sectionTypes: { label: string; value: string }[];
}

export interface AddressData {
  fullAddress: string;
  streetAddress: string;
  postalCode: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  establishmentName?: string;
  region?: string;
}

// Room Availability Types
export const roomAvailabilitySchema = z.object({
  id: z.string().optional(),
  periodId: z.string().nullable().optional(),
  subPeriodId: z.string().nullable().optional(),
  roomTypeId: z.string(),
  quantity: z.number().min(0, "La quantité doit être positive"),
  pricingType: z.nativeEnum(PricingType),
});

export const roomAvailabilityFormSchema = z
  .object({
    pricingType: z.nativeEnum(PricingType),
    availabilities: z
      .array(
        z.object({
          roomTypeId: z.string(),
          roomTypeName: z.string().optional(),
          quantity: z.number().min(0, "La quantité doit être positive"),
          selected: z.boolean(),
          dbId: z.string().optional(),
          totalRooms: z.number().optional(),
        })
      )
      .superRefine((availabilities, ctx) => {
        availabilities.forEach((availability, index) => {
          if (
            availability.totalRooms &&
            availability.quantity > availability.totalRooms
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `La quantité ne peut pas dépasser ${availability.totalRooms} chambres`,
              path: [index, "quantity"],
            });
          }
        });
      }),
    existingAvailabilities: z
      .array(
        z.object({
          roomTypeId: z.string(),
          quantity: z.number(),
          pricingType: z.nativeEnum(PricingType),
        })
      )
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (
      data.pricingType === PricingType.SALE ||
      data.pricingType === PricingType.ALLOTMENT
    ) {
      data.availabilities.forEach((availability, index) => {
        if (!availability.selected || !availability.totalRooms) return;

        // Get all existing availabilities for this room type (excluding current pricingType)
        const otherTypes: PricingType[] =
          data.pricingType === PricingType.SALE
            ? [PricingType.ALLOTMENT, PricingType.PURCHASE]
            : [PricingType.SALE, PricingType.PURCHASE];

        const existingQuantities = data.existingAvailabilities.filter(
          (existing) =>
            existing.roomTypeId === availability.roomTypeId &&
            otherTypes.includes(existing.pricingType as PricingType)
        );

        let purchaseQuantity = 0;
        let otherQuantity = 0;

        existingQuantities.forEach((existing) => {
          if (existing.pricingType === PricingType.PURCHASE) {
            purchaseQuantity = existing.quantity;
          } else {
            otherQuantity += existing.quantity;
          }
        });

        // Use PURCHASE quantity as limit if it exists, otherwise use totalRooms
        const limit =
          purchaseQuantity > 0 ? purchaseQuantity : availability.totalRooms;
        const totalUsed = availability.quantity + otherQuantity;

        if (totalUsed > limit) {
          const available = Math.max(0, limit - otherQuantity);
          const limitType = purchaseQuantity > 0 ? "achat" : "total";

          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Seulement ${available} chambres disponibles (${otherQuantity} déjà utilisées, limite ${limitType}: ${limit})`,
            path: ["availabilities", index, "quantity"],
          });
        }
      });
    }
  });

export const roomAvailabilityBulkSchema = z.object({
  periodId: z.string().optional(),
  subPeriodId: z.string().optional(),
  pricingType: z.nativeEnum(PricingType),
  availabilities: z.array(roomAvailabilitySchema),
});

export type RoomAvailability = z.infer<typeof roomAvailabilitySchema>;
export type RoomAvailabilityFormData = z.infer<
  typeof roomAvailabilityFormSchema
>;
export type RoomAvailabilityBulkData = z.infer<
  typeof roomAvailabilityBulkSchema
>;

export interface RoomAvailabilityWithRoom extends RoomAvailability {
  roomType: {
    id: string;
    name: string | null;
    adults: number | null;
    children: number | null;
    maxOccupancy: number | null;
  };
}

export const pricingTypeOptions = [
  { value: PricingType.PURCHASE, label: "Achat" },
  { value: PricingType.SALE, label: "Vente" },
  { value: PricingType.ALLOTMENT, label: "Allotement" },
] as const;

export const pricingTypeLabels: Record<PricingType, string> = {
  [PricingType.PURCHASE]: "Achat",
  [PricingType.SALE]: "Vente",
  [PricingType.ALLOTMENT]: "Allotement",
};
