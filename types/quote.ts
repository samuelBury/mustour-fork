import { QuoteStatus } from "@prisma/client";
import type {
  Quote,
  QuotedFlight,
  QuotedTransfer,
  QuotedAccommodation,
  QuotedRoom,
  Reservation,
  Client,
  TemporaryClient,
} from "@prisma/client";
import type { PassengerData } from "@/types/reservation";
import type {
  ReservationSelections,
  PassengerInfo,
} from "@/types/reservation/passengerSelection";
import type { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";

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

export interface AssignedPassenger {
  passengerId: string;
  firstName: string;
  lastName: string;
  age?: number;
  outsideParentRoom?: boolean;
  pricePerNight: number;
  isSingleRoom?: boolean;
  baseAdultPrice?: number;
  singleRoomSupplementPercent?: number;
  singleRoomFixedSupplement?: number;
}

/**
 * Passenger assignment with individual pricing for a room in a quote
 * More complete version with age type and position information
 */
export interface QuoteRoomPassengerAssignment {
  passengerId: string; // Garder "adult_0" pour compatibilité
  id?: string; // ID du ReservationPassenger
  linkedClientId?: string; // ID du client lié (Client ou TemporaryClient)
  isLinkedClient?: boolean; // Type de lien client (true = principal, false = recherché, null = temporaire)
  firstName?: string;
  lastName?: string;
  ageTypeId: string;
  ageTypeName: string;
  age?: number;
  position: number; // 1st adult, 2nd adult (position-based pricing)
  outsideParentRoom: boolean; // Child without 2 adults
  pricePerNight: number;
  totalPrice: number; // pricePerNight × nights

  // Single room supplement details (for individual adults)
  isSingleRoom?: boolean;
  baseAdultPrice?: number; // Base price before supplement
  singleRoomSupplementPercent?: number; // e.g., 30%
  singleRoomFixedSupplement?: number; // e.g., 50€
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
  capacity: number;
  assignedPassengers: QuoteRoomPassengerAssignment[];
  [key: string]: JsonValue | QuoteRoomPassengerAssignment[] | undefined;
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
// PASSENGER ASSIGNMENT TYPES
// ============================================

/**
 * Assignation d'un passager à un vol/transfert dans un devis
 * Stocké en JSON dans QuotedFlight.selectedSeats et QuotedTransfer
 */
export interface QuotePassengerAssignment {
  // Identifiant du passager
  passengerType: "adult" | "child" | "baby";
  passengerIndex: number;

  // Infos personnelles (snapshot au moment du devis)
  firstName?: string;
  lastName?: string;
  age?: number;

  // Détails du siège/prix
  seatClass: string;
  category: string;
  ageTypeId: string;
  ageTypeLabel: string;
  price: number;
}

/**
 * Structure des données passagers stockées dans Quote.passengerData
 */
export interface QuotePassengerData {
  passengers: Array<{
    type: "adult" | "child" | "baby";
    index: number;
    firstName?: string;
    lastName?: string;
    age?: number;
  }>;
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

/**
 * Input pour créer un devis avec les sélections de passagers
 * Utilisé par createQuoteAction pour créer automatiquement les QuotedFlight/Transfer/Accommodation
 */
export interface CreateQuoteWithSelectionsInput extends CreateQuoteInput {
  passengerSelections?: ReservationSelections;
  passengers?: PassengerInfo[];
  wizardHotelSelections?: WizardHotelSelection[]; // NEW: Hotel selections from wizard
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
  passengerAssignments: QuotePassengerAssignment[];
  agreedPrice: number;
  direction?: "aller" | "retour";
  order: number;
  notes?: string;
}

export interface UpdateFlightInput {
  passengerAssignments?: QuotePassengerAssignment[];
  agreedPrice?: number;
  order?: number;
  notes?: string;
}

// Transfer Management
export interface AddTransferInput {
  tripTransferId?: string;
  transferSnapshot: TransferSnapshot;
  passengerAssignments: QuotePassengerAssignment[];
  linkedFlightId?: string; // ID du QuotedFlight lié
  agreedPrice: number;
  direction?: "aller" | "retour";
  order: number;
  notes?: string;
}

export interface UpdateTransferInput {
  passengerAssignments?: QuotePassengerAssignment[];
  agreedPrice?: number;
  order?: number;
  notes?: string;
}

// Notes Management
export interface UpdateProductNotesInput {
  productId: string;
  productType: "flight" | "transfer";
  notes: string;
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
  rooms?: AddRoomInput[]; // NEW: Rooms to add with this accommodation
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
  pricingDateId?: string; // NEW: For inventory tracking
  roomSnapshot: RoomSnapshot;
  ageCombination: AgeCombination;
  quantity: number;
  pricePerNight: PricePerNight[];
  totalPrice: number;
  passengerAssignments?: QuoteRoomPassengerAssignment[]; // NEW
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
  reservation: Reservation & {
    client: Client | null;
    temporaryClient: TemporaryClient | null;
  };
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
