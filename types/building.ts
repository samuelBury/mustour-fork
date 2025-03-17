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
    type: z.enum(["following", "even", "odd"], {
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
    // Si le côté n'est pas "na", fromRoom et toRoom sont obligatoires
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
    // Pour un type pair, les numéros doivent être pairs
    if (data.type === "even") {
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
    // Pour un type impair, les numéros doivent être impairs
    if (data.type === "odd") {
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

// Nouveau schéma de corridor compatible avec Prisma
export const corridorSchema = z.object({
  dbId: z.string().optional(), // Ajout du champ optionnel dbId

  corridorSides: z
    .array(corridorSideSchema)
    .min(1, "Un couloir doit avoir au moins un côté (gauche ou droit)"),
});

// Définition pour les associations de types de chambres par numéro de chambre
export const floorRoomTypeSchema = z.object({
  dbId: z.string().optional(),
  roomNumber: z.number().min(1, "Le numéro de chambre doit être supérieur à 0"),
  roomTypeId: z.string().min(1, "Le type de chambre est requis"),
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
    roomTypeAssignments: z.array(floorRoomTypeSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.roomsCount !== undefined && data.roomsCount !== null) {
      let totalRoomsInCorridors = 0;
      // Parcourir tous les corridors et leurs côtés
      data.corridors.forEach((corridor) => {
        corridor.corridorSides.forEach((side) => {
          if (
            side.fromRoom !== undefined &&
            side.fromRoom !== null &&
            side.toRoom !== undefined &&
            side.toRoom !== null
          ) {
            if (side.type === "following") {
              totalRoomsInCorridors += side.toRoom - side.fromRoom + 1;
            } else if (side.type === "even") {
              totalRoomsInCorridors +=
                Math.floor((side.toRoom - side.fromRoom) / 2) + 1;
            } else if (side.type === "odd") {
              totalRoomsInCorridors +=
                Math.floor((side.toRoom - side.fromRoom) / 2) + 1;
            }
          }
        });
      });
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

export const buildingRoomTypeSchema = z.object({
  dbId: z.string().optional(),
  id: z.string().optional(),
  roomTypeId: z.string(),
  roomTypeName: z.string().optional(),
});

export const buildingSchema = z
  .object({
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
    roomTypes: z.array(buildingRoomTypeSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    // Récupérer tous les numéros de chambres avec leur emplacement
    const allRooms: Map<
      number,
      { floorIndex: number; corridorIndex: number; side: string }
    > = new Map();

    // Parcourir tous les étages et corridors pour collecter les numéros de chambres
    data.floors.forEach((floor, floorIndex) => {
      floor.corridors.forEach((corridor, corridorIndex) => {
        corridor.corridorSides.forEach((side, sideIndex) => {
          const from = side.fromRoom || 0;
          const to = side.toRoom || 0;

          if (from <= 0 || to <= 0 || from > to) return;

          // Générer les numéros de chambres selon le type
          const roomNumbers: number[] = [];

          switch (side.type) {
            case "following":
              for (let i = from; i <= to; i++) {
                roomNumbers.push(i);
              }
              break;
            case "even":
              for (let i = from; i <= to; i++) {
                if (i % 2 === 0) roomNumbers.push(i);
              }
              break;
            case "odd":
              for (let i = from; i <= to; i++) {
                if (i % 2 !== 0) roomNumbers.push(i);
              }
              break;
          }

          // Vérifier les doublons
          roomNumbers.forEach((num) => {
            if (allRooms.has(num)) {
              // On a trouvé un doublon
              const existing = allRooms.get(num)!;

              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `La chambre ${num} est déjà utilisée à l'étage ${
                  existing.floorIndex + 1
                }, couloir ${existing.corridorIndex + 1}, côté ${
                  existing.side === "left" ? "gauche" : "droit"
                }`,
                path: [
                  `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
                ],
              });
            } else {
              // Ajouter ce numéro à notre Map
              allRooms.set(num, {
                floorIndex,
                corridorIndex,
                side: side.side || (sideIndex === 0 ? "left" : "right"),
              });
            }
          });
        });
      });
    });
  });

export type Room = z.infer<typeof roomSchema>;
export type ConnectingRooms = z.infer<typeof connectingRoomsSchema>;
export type CorridorSide = z.infer<typeof corridorSideSchema>;
export type Corridor = z.infer<typeof corridorSchema>;
export type Floor = z.infer<typeof floorSchema>;
export type Building = z.infer<typeof buildingSchema>;
export type BuildingRoomType = z.infer<typeof buildingRoomTypeSchema>;
export type FloorRoomType = z.infer<typeof floorRoomTypeSchema>;
