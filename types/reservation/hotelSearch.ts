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

export const hotelSearchSchema = z.object({
  hotelName: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  checkInDate: z.string().min(1, "Date d'arrivée requise"),
  checkOutDate: z.string().min(1, "Date de départ requise"),
  rooms: z.array(hotelRoomConfigSchema).min(1, "Au moins une chambre requise"),
}).refine(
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

export interface RoomTypeOption {
  value: string;
  label: string;
  capacity: number;
  category: string;
}