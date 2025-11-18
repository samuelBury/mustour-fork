import { z } from "zod";
import { RoomCombinationWithBreakdown } from "./hotelSearch";

// Zod schemas for nested structures
const occupantDetailSchema = z.object({
  ageTypeId: z.string(),
  ageTypeName: z.string(),
  price: z.number().nullable(),
  position: z.number(),
  minAge: z.number(),
  maxAge: z.number(),
  ageUnit: z.string(),
  outsideParentRoom: z.boolean(),
});

const roomDetailSchema = z.object({
  roomIndex: z.number(),
  roomId: z.string(),
  roomName: z.string(),
  roomPrice: z.number(),
  occupants: z.array(occupantDetailSchema),
});

const nightlyPriceBreakdownSchema = z.object({
  date: z.string(),
  pricePerRoom: z.array(z.number()),
  totalNightPrice: z.number(),
  sourceType: z.enum(["period", "subperiod"]),
  sourceName: z.string().optional(),
  roomDetails: z.array(roomDetailSchema),
});

const roomPriceSchema = z.object({
  ageTypeId: z.string(),
  ageTypeName: z.string(),
  minAge: z.number(),
  maxAge: z.number(),
  ageUnit: z.string(),
  salePrice: z.number(),
  position: z.number(),
});

const roomInCombinationSchema = z.object({
  roomId: z.string(),
  roomName: z.string(),
  capacity: z.number(),
  sourcePricingDateId: z.string(),
  sourcePurchaseDate: z.string(),
  prices: z.array(roomPriceSchema),
});

const roomCombinationWithBreakdownSchema = z.object({
  efficiency: z.number(),
  totalPrice: z.number(),
  rooms: z.array(roomInCombinationSchema),
  sourcePricingDates: z.array(z.string()),
  nightlyBreakdown: z.array(nightlyPriceBreakdownSchema).optional(),
  totalNights: z.number().optional(),
});

/**
 * Zod schema for hotel selection data validation
 */
export const hotelSelectionSchema = z.object({
  hotelId: z.string().min(1, "ID de l'hôtel requis"),
  hotelTitle: z.string().min(1, "Titre de l'hôtel requis"),
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
  combination: roomCombinationWithBreakdownSchema,
});

/**
 * Represents the user's selected hotel and room combination
 * This data is stored when the user submits a reservation
 */
export interface HotelSelectionData {
  hotelId: string;
  hotelTitle: string;
  checkInDate: string; // ISO date string
  checkOutDate: string; // ISO date string
  combination: RoomCombinationWithBreakdown; // Complete combination with pricing breakdown
}

/**
 * Extended hotel selection with unique identifier for multidestination support
 * selectionId allows tracking which bookings belong to which selection
 * bookingIds are populated when loading from database
 */
export interface HotelSelectionDataWithId extends HotelSelectionData {
  selectionId: string; // UUID generated client-side
  bookingIds?: string[]; // IDs of bookings in database (if loaded)
}

/**
 * Zod schema for hotel selection with ID (multidestination)
 */
export const hotelSelectionWithIdSchema = hotelSelectionSchema.extend({
  selectionId: z.string().uuid("ID de sélection invalide"),
  bookingIds: z.array(z.string()).optional(),
});
