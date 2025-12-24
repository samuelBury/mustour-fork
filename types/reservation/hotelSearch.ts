import { z } from "zod";

// Zod schemas for validation
export const hotelRoomConfigSchema = z.object({
  roomType: z.string().min(1, "Type de chambre requis"),
  adults: z.number(),
  childrens: z.number().min(0),
  childrenAges: z.array(z.number().min(0).max(18)),
  babies: z.number().min(0),
  babiesAges: z.array(z.number().min(0).max(24)),
});

// Base schema without refinement
const hotelSearchBaseSchema = z.object({
  hotelName: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
  rooms: z.array(hotelRoomConfigSchema).min(1, "Au moins une chambre requise"),
});

// Schema for frontend with date validation
export const hotelSearchSchema = hotelSearchBaseSchema.refine(
  (data) => {
    if (data.checkInDate && data.checkOutDate) {
      return new Date(data.checkOutDate) > new Date(data.checkInDate);
    }
    return true;
  },
  {
    message: "La date de départ doit être après la date d'arrivée",
    path: ["checkOutDate"],
  }
);

// Schema for API validation (includes organizationId added by the route)
export const hotelSearchCriteriaSchema = hotelSearchBaseSchema
  .extend({
    organizationId: z.string().min(1, "Organization ID requis"),
  })
  .refine(
    (data) => {
      if (data.checkInDate && data.checkOutDate) {
        return new Date(data.checkOutDate) > new Date(data.checkInDate);
      }
      return true;
    },
    {
      message: "La date de départ doit être après la date d'arrivée",
      path: ["checkOutDate"],
    }
  );

// Schema for manual room search (single room)
const manualRoomSearchBaseSchema = z.object({
  hotelName: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
  room: hotelRoomConfigSchema, // Une seule chambre
});

// Schema for simple hotel search (no room config, filtering done frontend)
const simpleHotelSearchBaseSchema = z.object({
  hotelName: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
});

// Schema for simple hotel search API validation
export const simpleHotelSearchCriteriaSchema = simpleHotelSearchBaseSchema
  .extend({
    organizationId: z.string().min(1, "Organization ID requis"),
  })
  .refine(
    (data) => {
      if (data.checkInDate && data.checkOutDate) {
        return new Date(data.checkOutDate) > new Date(data.checkInDate);
      }
      return true;
    },
    {
      message: "La date de départ doit être après la date d'arrivée",
      path: ["checkOutDate"],
    }
  );

// Schema for manual room search API validation
export const manualRoomSearchCriteriaSchema = manualRoomSearchBaseSchema
  .extend({
    organizationId: z.string().min(1, "Organization ID requis"),
  })
  .refine(
    (data) => {
      if (data.checkInDate && data.checkOutDate) {
        return new Date(data.checkOutDate) > new Date(data.checkInDate);
      }
      return true;
    },
    {
      message: "La date de départ doit être après la date d'arrivée",
      path: ["checkOutDate"],
    }
  );

// TypeScript interfaces
export interface HotelRoomConfig {
  roomType: string; // Format: "capacity-category" ex: "2-Standard", "4-Deluxe"
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
}

export interface HotelSearchFormData {
  hotelName?: string;
  rating?: number;
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
  rooms: HotelRoomConfig[];
}

export interface HotelSearchCriteria extends HotelSearchFormData {
  organizationId: string;
}

export interface RoomTypeOption {
  value: string;
  label: string;
  capacity: number;
  category: string;
}

// Room matching types for search results
export interface AvailableRoomType {
  roomId: string;
  roomName: string;
  capacity: number;
  quantity: number;
  prices: Array<{
    ageTypeId: string;
    ageTypeLabel: string;
    minAge: number;
    maxAge: number;
    ageUnit: string;
    price: number;
    position: number;
    sellingPrice: number;
    outsideParentRoom: boolean;
  }>;
}

// Extended room type with source metadata for multi-pricingDate pooling
export interface AvailableRoomTypeWithSource extends AvailableRoomType {
  sourcePricingDateId: string;
  sourcePurchaseDate: string;
}

export interface RoomInCombination {
  roomId: string;
  roomName: string;
  capacity: number;
  sourcePricingDateId: string; // Which pricingDate this room comes from
  sourcePurchaseDate: string; // Purchase date for traceability
  prices: Array<{
    ageTypeId: string;
    ageTypeName: string;
    minAge: number;
    maxAge: number;
    ageUnit: string;
    salePrice: number;
    position: number;
  }>;
}

export interface RoomCombination {
  efficiency: number; // Average efficiency (0-1, closer to 1 = better)
  totalPrice: number; // Total price for all rooms (optimization metric)
  rooms: RoomInCombination[]; // List of assigned rooms in order
  sourcePricingDates: string[]; // List of unique pricingDate IDs used
}

// Occupant detail for a specific room (represents individual guest)
export interface OccupantDetail {
  ageTypeId: string;
  ageTypeName: string;
  price: number | null; // Individual price for this guest (null if no price found)
  position: number;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  outsideParentRoom: boolean;
}

// Room detail for nightly breakdown (showing occupants per room)
export interface RoomDetail {
  roomIndex: number; // Index of the room (0, 1, 2...)
  roomId: string; // Room type ID
  roomName: string; // Room type name
  roomPrice: number; // Total price for this room this night
  occupants: OccupantDetail[]; // List of occupants in this room
}

// Nightly price breakdown for displaying to users
export interface NightlyPriceBreakdown {
  date: string; // ISO date of the night
  pricePerRoom: number[]; // Price for each room this night
  totalNightPrice: number; // Total price for all rooms this night
  sourceType: "period" | "subperiod"; // Whether price comes from main period or sub-period
  sourceName?: string; // Name of the period/sub-period
  roomDetails: RoomDetail[]; // Detailed breakdown by room with occupants
}

// Room combination with night-by-night breakdown
export interface RoomCombinationWithBreakdown extends RoomCombination {
  nightlyBreakdown?: NightlyPriceBreakdown[]; // Night-by-night pricing details
  totalNights?: number; // Total number of nights
}

// Hotel search result
export interface HotelSearchResult {
  id: string;
  title: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  region?: string;
  stars?: number;
  photo?: string | null;
  latitude?: number;
  longitude?: number;
  combinations: RoomCombinationWithBreakdown[];
}

// API Response
export interface HotelSearchResponse {
  success: boolean;
  data?: HotelSearchResult[];
  count?: number;
  error?: string;
}

// Room passenger assignment for manual selection
export interface RoomPassengerAssignment {
  roomType: string;
  assignedPassengerIds: string[]; // IDs of passengers assigned to this room
}

// Passenger with unique ID for tracking assignments
export interface PassengerWithId {
  id: string; // Format: "adult-0", "child-1", "baby-0"
  type: "adult" | "child" | "baby";
  age?: number;
  firstName?: string;
  lastName?: string;
  civility?: "Monsieur" | "Madame";
}

// Helper function to generate passenger ID
export const getPassengerId = (type: string, index: number): string =>
  `${type}-${index}`;

// Helper function to get passenger display label
export const getPassengerLabel = (
  passenger: PassengerWithId,
  typeIndex: number
): string => {
  // Priority 1: Full name if available
  if (passenger.firstName || passenger.lastName) {
    return `${passenger.firstName || ""} ${passenger.lastName || ""}`.trim();
  }
  // Priority 2: Civility if no name
  if (passenger.civility) {
    return passenger.civility === "Monsieur" ? "Mr" : "Mme";
  }
  // Fallback: Generic label
  const typeLabels: Record<string, string> = {
    adult: "Adulte",
    child: "Enfant",
    baby: "Bébé",
  };
  return `${typeLabels[passenger.type] || passenger.type} ${typeIndex + 1}`;
};

// ============================================
// Types pour la recherche manuelle de chambres
// ============================================

// Critères pour recherche manuelle d'une seule chambre
export interface ManualRoomSearchCriteria {
  organizationId: string;
  hotelName?: string;
  rating?: number;
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
  room: HotelRoomConfig; // Une seule chambre
}

// Prix par type d'âge pour l'affichage détaillé
export interface AgeTypePriceDetail {
  ageTypeId: string;
  ageTypeName: string;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  pricePerNight: number;
  totalPrice: number;
  position: number;
}

/**
 * Représente une option d'équipement d'une chambre (WiFi, TV, etc.)
 */
export interface RoomEquipmentOption {
  code: string;
  label: string;
}

/**
 * Résultat d'une chambre disponible avec prix par type d'âge.
 * Inclut les informations nécessaires pour le filtrage et l'affichage.
 */
export interface ManualRoomAvailability {
  // Identifiant et nom de la chambre
  roomId: string;
  roomName: string;

  // Capacités
  capacity: number;
  quantity: number;

  // Prix calculés
  totalPrice: number;
  totalNights: number;
  pricesByAgeType: AgeTypePriceDetail[];
  nightlyBreakdown?: NightlyPriceBreakdown[];

  // Informations pour le filtrage (ajoutées pour la sélection par étapes)
  type?: string; // Type de chambre (Suite, Chambre, Appartement, etc.)
  size?: number; // Surface en m²
  adults?: number; // Capacité max adultes
  children?: number; // Capacité max enfants
  infants?: number; // Capacité max bébés
  photo?: string; // URL de la photo
  view?: string; // Vue de la chambre (Mer, Jardin, etc.) - provient de sections[0].view
  equipmentOptions?: RoomEquipmentOption[]; // Équipements (WiFi, TV, Climatisation, etc.)
}

// Résultat de recherche manuelle pour un hôtel
export interface ManualHotelSearchResult {
  id: string;
  title: string;
  address?: string;
  city?: string;
  country?: string;
  stars?: number;
  photo?: string | null;
  availableRooms: ManualRoomAvailability[];
}

// Sélection manuelle d'une chambre
export interface ManualRoomSelection {
  roomIndex: number; // Index de la chambre dans roomAssignments
  hotelId: string;
  hotelTitle: string;
  room: ManualRoomAvailability;
  checkInDate: string;
  checkOutDate: string;
}

// Response API pour recherche manuelle
export interface ManualRoomSearchResponse {
  success: boolean;
  data?: ManualHotelSearchResult[];
  error?: string;
}

// =============================================================================
// Types pour la nouvelle recherche simplifiée (hotelSearch.service.ts)
// =============================================================================

// Re-export des types du nouveau service pour la cohérence
export type {
  HotelSearchParams,
  RoomPrice,
  RoomWithPrices,
  HotelWithRooms,
} from "@/services/reservation/hotelSearch.service";
