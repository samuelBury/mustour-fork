import { QuoteStatus } from "@prisma/client";
import type {
  Quote,
  QuotedFlight,
  QuotedTransfer,
  QuotedAccommodation,
  QuotedRoom,
} from "@prisma/client";
import type { PassengerData } from "@/types/reservation";

// ============================================
// SNAPSHOT TYPES (JSON structures)
// ============================================

// Type pour les proprietes additionnelles JSON (compatible Prisma JsonValue)
type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface FlightSnapshot {
  flightNumber: string;
  airline: string;
  departureAirport: string;
  departureAirportName: string;
  arrivalAirport: string;
  arrivalAirportName: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  duration?: string;
  availableSeats?: number;
  class?: string;
  baggage?: {
    allowed: boolean;
    weight?: string;
  };
  [key: string]: JsonValue | undefined;
}

export interface TransferSnapshot {
  vehicleType: string;
  capacity: number;
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  departureTime?: string;
  arrivalTime?: string;
  duration?: string;
  [key: string]: JsonValue | undefined;
}

export interface AccommodationSnapshot {
  hostingName: string;
  address: string;
  city: string;
  country: string;
  stars?: number;
  photos?: string[];
  description?: string;
  facilities?: string[];
  [key: string]: JsonValue | undefined;
}

export interface RoomSnapshot {
  roomTypeName: string;
  size?: number;
  bedTypes?: Array<{
    type: string;
    count: number;
  }>;
  maxOccupancy?: number;
  equipments?: string[];
  photos?: string[];
  view?: string;
  [key: string]: JsonValue | undefined;
}

export interface PricePerNight {
  date: string;
  price: number;
  breakdown?: Record<string, number>;
}

export interface AgeCombination {
  adults: number;
  children?: number;
  childrenAges?: number[];
  babies?: number;
  babiesAges?: number[];
}

// ============================================
// INPUT TYPES (for repository functions)
// ============================================

// Quote Management
export interface CreateQuoteInput {
  reservationId: string;
  organizationId: string;
  flightSearchData?: Record<string, unknown>;
  hotelSearchData?: Record<string, unknown>;
  transferSearchData?: Record<string, unknown>;
  passengerData?: PassengerData;
  status?: QuoteStatus;
  notes?: string;
  validUntil?: Date;
}

export interface UpdateQuoteInput {
  flightSearchData?: Record<string, unknown>;
  hotelSearchData?: Record<string, unknown>;
  transferSearchData?: Record<string, unknown>;
  passengerData?: PassengerData;
  notes?: string;
  validUntil?: Date;
}

// Flight Management
export interface AddFlightInput {
  tripFlightId?: string;
  flightSnapshot: FlightSnapshot;
  selectedSeats?: Record<string, string>; // {passengerName: seatNumber}
  agreedPrice: number;
  direction?: "aller" | "retour";
  order: number;
}

export interface UpdateFlightInput {
  selectedSeats?: Record<string, string>;
  agreedPrice?: number;
  order?: number;
}

// Transfer Management
export interface AddTransferInput {
  tripTransferId?: string;
  transferSnapshot: TransferSnapshot;
  linkedFlightId?: string; // ID du QuotedFlight lié
  agreedPrice: number;
  direction?: "aller" | "retour";
  order: number;
}

export interface UpdateTransferInput {
  agreedPrice?: number;
  order?: number;
}

// Accommodation Management
export interface AddAccommodationInput {
  tripAccommodationId?: string;
  accommodationSnapshot: AccommodationSnapshot;
  pricingPeriodId?: string;
  checkInDate: Date;
  checkOutDate: Date;
  totalPrice: number;
  order: number;
}

export interface UpdateAccommodationInput {
  checkInDate?: Date;
  checkOutDate?: Date;
  totalPrice?: number;
  order?: number;
}

// Room Management
export interface AddRoomInput {
  roomTypeId?: string;
  roomSnapshot: RoomSnapshot;
  ageCombination: AgeCombination;
  quantity: number;
  pricePerNight: PricePerNight[];
  totalPrice: number;
  restauration?: {
    type: string;
    pricePerPerson: number;
    totalPrice: number;
  };
}

export interface UpdateRoomInput {
  quantity?: number;
  pricePerNight?: PricePerNight[];
  totalPrice?: number;
  restauration?: {
    type: string;
    pricePerPerson: number;
    totalPrice: number;
  };
}

// ============================================
// RETURN TYPES (with relations)
// ============================================

export interface QuoteWithProducts extends Quote {
  quotedFlights: QuotedFlight[];
  quotedTransfers: QuotedTransfer[];
  quotedAccommodations: (QuotedAccommodation & {
    quotedRooms: QuotedRoom[];
  })[];
}

export interface QuotedAccommodationWithRooms extends QuotedAccommodation {
  quotedRooms: QuotedRoom[];
}

// ============================================
// UTILITY TYPES
// ============================================

export interface QuoteSummary {
  id: string;
  quoteNumber: number;
  status: QuoteStatus;
  totalPrice: number | null;
  currency: string;
  createdAt: Date;
  validUntil: Date | null;
  productsCount: {
    flights: number;
    transfers: number;
    accommodations: number;
    rooms: number;
  };
}
