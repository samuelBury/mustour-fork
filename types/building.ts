import { z } from "zod";

export const roomSchema = z.object({
  dbId: z.string().optional(),
  number: z.number().min(1),
});

export const connectingRoomsSchema = z.object({
  dbId: z.string().optional(),
  rooms: z.array(z.number().min(1)).min(2),
});

export const corridorSideSchema = z.object({
  dbId: z.string().optional(),
  type: z.enum(["suivis", "pair", "impair"]),
  side: z.enum(["left", "right", "na"]).optional(),
  fromRoom: z
    .number()
    .min(1, "La chambre de départ ne peut pas etre zero")
    .optional(),
  toRoom: z
    .number()
    .min(1, "La chambre d'arrivée ne peut pas etre zero")
    .optional(),
  view: z.string().optional(),
});

export const corridorSchema = z.object({
  leftSide: corridorSideSchema.optional(),
  rightSide: corridorSideSchema.optional(),
});

export const floorSchema = z.object({
  dbId: z.string().optional(),
  number: z.number().optional(),
  side: z.enum(["left", "right"]).optional(),
  roomsCount: z.number().optional(),
  corridorsCount: z.number().optional(),
  corridors: z.array(corridorSchema),
  connectingRooms: z.array(connectingRoomsSchema),
});

export const buildingSchema = z.object({
  dbId: z.string().optional(),
  type: z.string().optional(),
  name: z.string().optional(),
  buildingNumber: z.number().optional(),
  totalRooms: z.number().optional(),
  floorsCount: z.number().optional(),
  floors: z.array(floorSchema),
  hostingId: z.string().optional(),
});

export type Room = z.infer<typeof roomSchema>;
export type ConnectingRooms = z.infer<typeof connectingRoomsSchema>;
export type CorridorSide = z.infer<typeof corridorSideSchema>;
export type Corridor = z.infer<typeof corridorSchema>;
export type Floor = z.infer<typeof floorSchema>;
export type Building = z.infer<typeof buildingSchema>;
