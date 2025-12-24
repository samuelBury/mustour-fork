import { z } from "zod";
import { PassengerInfo } from "@/types/reservation/passengerSelection";
import { HotelWithRooms, RoomWithPrices } from "@/types/reservation/hotelSearch";

// Zod schema for room filter
export const roomFilterSchema = z.object({
  roomType: z.string().optional(),
  view: z.string().optional(),
  options: z.array(z.string()).default([]),
});

export type RoomFilter = z.infer<typeof roomFilterSchema>;

// Zod schema for room slot
export const roomSlotSchema = z.object({
  id: z.string(),
  index: z.number(),
  filter: roomFilterSchema,
  assignedPassengerIds: z.array(z.string()).default([]),
});

// Room slot representing a virtual room configuration
export interface RoomSlot {
  id: string;
  index: number;
  filter: RoomFilter;
  assignedPassengerIds: string[];
}

// Main form state
export interface HotelSearchFormState {
  checkInDate: string;
  checkOutDate: string;
  location: string;
  stars: number | null;
  rooms: RoomSlot[];
  selectedRoomIndices: number[]; // For batch filtering
}

// Zod schema for form validation
export const hotelSearchFormSchema = z.object({
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
  location: z.string().optional(),
  stars: z.number().min(1).max(5).nullable().optional(),
  rooms: z.array(roomSlotSchema),
  selectedRoomIndices: z.array(z.number()).default([]),
});

export type HotelSearchFormData = z.infer<typeof hotelSearchFormSchema>;

// Re-export PassengerInfo for convenience
export type { PassengerInfo } from "@/types/reservation/passengerSelection";

// Props for the main form component
export interface HotelSearchFormProps {
  passengers?: PassengerInfo[];
  onSearch?: (data: HotelSearchFormData) => void;
}

// Helper to create a new room slot
export const createRoomSlot = (index: number): RoomSlot => ({
  id: crypto.randomUUID(),
  index,
  filter: {
    roomType: "",
    view: "",
    options: [],
  },
  assignedPassengerIds: [],
});

// Helper to get passenger display label
export const getPassengerDisplayLabel = (passenger: PassengerInfo): string => {
  // Use the label field from PassengerInfo (already computed)
  return passenger.label;
};

// Helper to create unique passenger ID
export const getPassengerId = (passenger: PassengerInfo): string => {
  return `${passenger.type}-${passenger.index}`;
};

// =============================================================================
// Types pour la recherche d'hôtels
// =============================================================================

/**
 * Phases de la recherche d'hôtels:
 * - idle: Pas de recherche en cours
 * - searching: Recherche des hôtels en cours
 * - results: Affichage de la liste des hôtels
 * - selected: Un hôtel a été sélectionné
 */
export type SearchPhase = "idle" | "searching" | "results" | "selected";
