import { z } from "zod";

export const roomSchema = z.object({
  dbId: z.string().optional(),
  number: z.number().min(1),
});

export const connectingRoomsSchema = z.object({
  dbId: z.string().optional(),
  rooms: z
    .array(
      z
        .number({
          required_error: "Le numéro de chambre est obligatoire",
          invalid_type_error: "Le numéro de chambre doit être un nombre",
        })
        .min(1, "Le numéro de chambre doit être au moins 1")
    )
    .min(2, "Il faut au moins 2 chambres communicantes"),
});

export const corridorSideSchema = z
  .object({
    dbId: z.string().optional(),
    type: z.enum(["suivis", "pair", "impair"], {
      errorMap: () => ({
        message: "Le type doit être 'suivis', 'pair' ou 'impair'",
      }),
    }),
    side: z
      .enum(["left", "right", "na"], {
        errorMap: () => ({
          message: "Le côté doit être 'gauche', 'droite' ou 'n/a'",
        }),
      })
      .optional(),
    fromRoom: z
      .number()
      .min(1, "La chambre de départ ne peut pas être zéro")
      .nullable()
      .optional(),
    toRoom: z
      .number()
      .min(1, "La chambre d'arrivée ne peut pas être zéro")
      .nullable()
      .optional(),
    view: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // Si side n'est pas "na", fromRoom et toRoom sont obligatoires
    if (data.side !== "na") {
      if (data.fromRoom === undefined || data.fromRoom === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le numéro de la première chambre est obligatoire",
          path: ["fromRoom"],
        });
      }
      if (data.toRoom === undefined || data.toRoom === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le numéro de la dernière chambre est obligatoire",
          path: ["toRoom"],
        });
      }
    }

    // Vérifier que fromRoom < toRoom
    if (
      data.fromRoom !== undefined &&
      data.toRoom !== undefined &&
      data.fromRoom !== null &&
      data.toRoom !== null &&
      data.fromRoom >= data.toRoom
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "La chambre de départ doit être inférieure à la chambre d'arrivée",
        path: ["toRoom"],
      });
    }

    // Vérifier que si le type est "pair", les numéros sont pairs
    if (data.type === "pair") {
      if (
        data.fromRoom !== undefined &&
        data.fromRoom !== null &&
        data.fromRoom % 2 !== 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Pour un type 'pair', la chambre de départ doit être un nombre pair",
          path: ["fromRoom"],
        });
      }
      if (
        data.toRoom !== undefined &&
        data.toRoom !== null &&
        data.toRoom % 2 !== 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Pour un type 'pair', la chambre d'arrivée doit être un nombre pair",
          path: ["toRoom"],
        });
      }
    }

    // Vérifier que si le type est "impair", les numéros sont impairs
    if (data.type === "impair") {
      if (
        data.fromRoom !== undefined &&
        data.fromRoom !== null &&
        data.fromRoom % 2 === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Pour un type 'impair', la chambre de départ doit être un nombre impair",
          path: ["fromRoom"],
        });
      }
      if (
        data.toRoom !== undefined &&
        data.toRoom !== null &&
        data.toRoom % 2 === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Pour un type 'impair', la chambre d'arrivée doit être un nombre impair",
          path: ["toRoom"],
        });
      }
    }
  });

// Schéma de corridor qui permet d'avoir soit les deux côtés, soit un seul côté
export const corridorSchema = z
  .object({
    leftSide: corridorSideSchema.optional().nullable(),
    rightSide: corridorSideSchema.optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.leftSide && !data.rightSide) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Un couloir doit avoir au moins un côté (gauche ou droit)",
        path: ["leftSide", "rightSide", "side"],
      });
    }
  });

export const floorSchema = z
  .object({
    dbId: z.string().optional(),
    number: z.number().nullable().optional(),
    side: z
      .enum(["left", "right"], {
        errorMap: () => ({ message: "Le côté doit être 'gauche' ou 'droite'" }),
      })
      .optional(),
    roomsCount: z.number().nullable().optional(),
    corridorsCount: z.number().nullable().optional(),
    corridors: z.array(corridorSchema),
    connectingRooms: z.array(connectingRoomsSchema),
  })
  .superRefine((data, ctx) => {
    // Vérifier que le nombre total de chambres dans les corridors correspond au roomsCount
    if (data.roomsCount !== undefined && data.roomsCount !== null) {
      let totalRoomsInCorridors = 0;

      // Calculer le nombre total de chambres dans tous les corridors
      data.corridors.forEach((corridor) => {
        // Côté gauche
        if (corridor.leftSide) {
          const { fromRoom, toRoom, type } = corridor.leftSide;
          if (
            fromRoom !== undefined &&
            toRoom !== undefined &&
            fromRoom !== null &&
            toRoom !== null
          ) {
            if (type === "suivis") {
              totalRoomsInCorridors += toRoom - fromRoom + 1;
            } else if (type === "pair") {
              // Pour les pairs, on compte les nombres pairs entre fromRoom et toRoom
              totalRoomsInCorridors += Math.floor((toRoom - fromRoom) / 2) + 1;
            } else if (type === "impair") {
              // Pour les impairs, on compte les nombres impairs entre fromRoom et toRoom
              totalRoomsInCorridors += Math.floor((toRoom - fromRoom) / 2) + 1;
            }
          }
        }

        // Côté droit
        if (corridor.rightSide) {
          const { fromRoom, toRoom, type } = corridor.rightSide;
          if (
            fromRoom !== undefined &&
            toRoom !== undefined &&
            fromRoom !== null &&
            toRoom !== null
          ) {
            if (type === "suivis") {
              totalRoomsInCorridors += toRoom - fromRoom + 1;
            } else if (type === "pair") {
              totalRoomsInCorridors += Math.floor((toRoom - fromRoom) / 2) + 1;
            } else if (type === "impair") {
              totalRoomsInCorridors += Math.floor((toRoom - fromRoom) / 2) + 1;
            }
          }
        }
      });

      // Vérifier si le total correspond au roomsCount
      if (
        totalRoomsInCorridors !== 0 &&
        totalRoomsInCorridors !== data.roomsCount
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Le nombre total de chambres dans les couloirs (${totalRoomsInCorridors}) ne correspond pas au nombre de chambres spécifié (${data.roomsCount})`,
          path: ["roomsCount"],
        });
      }
    }
  });

export const buildingSchema = z.object({
  dbId: z.string().optional(),
  id: z.string().optional(),
  type: z
    .string({
      required_error: "Le type de bâtiment est obligatoire",
    })
    .optional()
    .nullable(),
  name: z.string().optional().nullable(),
  buildingNumber: z.number().optional().nullable(),
  totalRooms: z.number().optional().nullable(),
  floorsCount: z.number().optional().nullable(),
  floors: z.array(floorSchema),
  hostingId: z.string().optional(),
});

export type Room = z.infer<typeof roomSchema>;
export type ConnectingRooms = z.infer<typeof connectingRoomsSchema>;
export type CorridorSide = z.infer<typeof corridorSideSchema>;
export type Corridor = z.infer<typeof corridorSchema>;
export type Floor = z.infer<typeof floorSchema>;
export type Building = z.infer<typeof buildingSchema>;
