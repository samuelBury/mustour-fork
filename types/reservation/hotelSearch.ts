import { z } from "zod";

// Zod schemas for validation
export const hotelRoomConfigSchema = z.object({
  roomType: z.string().min(1, "Type de chambre requis"),
  adults: z.number().min(1, "Au moins 1 adulte par chambre"),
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
