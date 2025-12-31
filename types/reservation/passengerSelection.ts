import { FlightSeatPrice, FlightSearchResult } from "./flightSearch";

// Constantes pour les labels de types de passagers
export const PASSENGER_TYPE_LABELS = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bébé",
} as const;

export type PassengerType = keyof typeof PASSENGER_TYPE_LABELS;

export interface PassengerSeatAssignment {
  passengerType: "adult" | "child" | "baby";
  passengerIndex: number;
  seatClass: string;
  category: string;
  ageTypeId: string;
  ageTypeLabel: string;
  price: number;
}

export interface FlightPassengerSelection {
  flightId: string;
  direction: "aller" | "retour";
  assignments: PassengerSeatAssignment[];
  totalPrice: number;
  // Snapshot complet du vol (pour création du devis)
  flightSnapshot?: FlightSearchResult;
  // Infos du vol pour affichage
  departureCity?: string;
  arrivalCity?: string;
  departureDate?: string;
  // Notes pour ce vol/transfert (avec passagers tagués)
  notes?: string;
}

export interface ReservationSelections {
  flights: FlightPassengerSelection[];
  transfers: FlightPassengerSelection[];
}

// Filtre basé sur les dates des passagers sélectionnés
export interface PassengerDateFilter {
  departureDates: string[]; // Dates ISO des passagers sélectionnés (pour filtrer vols aller)
  returnDates: string[]; // Dates ISO des passagers sélectionnés (pour filtrer vols retour)
}

export interface PassengerInfo {
  id?: string; // ID du ReservationPassenger
  type: "adult" | "child" | "baby";
  index: number;
  label: string;
  age?: number;
  firstName?: string;
  lastName?: string;
  civility?: "Monsieur" | "Madame";
  linkedClientId?: string; // ID du client lié
  isLinkedClient?: boolean; // Type de lien client (true = principal, false = recherché, null = temporaire)
}

export interface PassengerSelectionPanelProps {
  flightId: string;
  direction: "aller" | "retour";
  prices: FlightSeatPrice[];
  passengers: PassengerInfo[];
  currentSelection?: FlightPassengerSelection;
  onSelectionChange: (selection: FlightPassengerSelection) => void;
  onClose: () => void;
}

export const getPassengerTypeFromAgeType = (
  ageTypeLabel: string
): "adult" | "child" | "baby" => {
  const label = ageTypeLabel.toLowerCase();
  if (
    label.includes("bébé") ||
    label.includes("bebe") ||
    label.includes("baby")
  ) {
    return "baby";
  }
  if (label.includes("enfant") || label.includes("child")) {
    return "child";
  }
  return "adult";
};

// Types for price-first selection flow
export interface SelectedPriceInfo {
  seatClass: string;
  category: string;
  ageTypeId: string;
  ageTypeLabel: string;
  minAge: number;
  maxAge: number;
  price: number;
  key: string; // `${seatClass}|${category}|${ageTypeId}`
}

export interface PassengerEligibility {
  passengerKey: string; // `${type}-${index}`
  isEligible: boolean;
  isAlreadyAssigned: boolean;
  assignedToFlightId?: string;
  reason?: string;
}

// Helper to check if passenger is eligible for a price based on age
export const isPassengerEligibleForPrice = (
  passenger: PassengerInfo,
  price: { minAge: number; maxAge: number; ageTypeLabel: string }
): boolean => {
  const priceType = getPassengerTypeFromAgeType(price.ageTypeLabel);

  // Type must match first
  if (priceType !== passenger.type) {
    return false;
  }

  // Adults are always eligible for adult prices (no specific age stored)
  if (passenger.type === "adult") {
    return true;
  }

  // Children and babies must have age within range
  if (passenger.age === undefined) {
    return false;
  }

  return passenger.age >= price.minAge && passenger.age <= price.maxAge;
};

export const getDefaultPriceForPassenger = (
  passenger: PassengerInfo,
  prices: FlightSeatPrice[]
): FlightSeatPrice | undefined => {
  const matchingPrices = prices.filter((price) => {
    const priceType = getPassengerTypeFromAgeType(price.ageTypeLabel);
    return priceType === passenger.type;
  });

  return matchingPrices[0];
};

// New format input
export interface PassengerDataInput {
  passengers: Array<{
    id?: string;
    linkedClientId?: string;
    isLinkedClient?: boolean;
    type: "adult" | "child" | "baby";
    age?: number;
    firstName?: string;
    lastName?: string;
    civility?: "Monsieur" | "Madame";
  }>;
}

// Legacy format input for backwards compatibility
export interface LegacyPassengerDataInput {
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
}

const getPassengerLabel = (
  type: "adult" | "child" | "baby",
  index: number,
  firstName?: string,
  lastName?: string,
  civility?: "Monsieur" | "Madame"
): string => {
  // Priority 1: Full name if available
  if (firstName && lastName) {
    return `${firstName} ${lastName}`;
  }
  if (firstName) {
    return firstName;
  }
  if (lastName) {
    return lastName;
  }
  // Priority 2: Civility if no name
  if (civility) {
    return civility === "Monsieur" ? "Mr" : "Mme";
  }
  // Fallback: Generic label
  const typeLabels = { adult: "Adulte", child: "Enfant", baby: "Bebe" };
  return `${typeLabels[type]} ${index + 1}`;
};

export const createPassengerInfoList = (
  passengerData: PassengerDataInput | LegacyPassengerDataInput | null
): PassengerInfo[] => {
  if (!passengerData) return [];

  // New format with passengers array
  if (
    "passengers" in passengerData &&
    Array.isArray(passengerData.passengers)
  ) {
    const indexByType = { adult: 0, child: 0, baby: 0 };

    return passengerData.passengers.map((passenger) => {
      const index = indexByType[passenger.type];
      indexByType[passenger.type]++;

      return {
        type: passenger.type,
        index,
        label: getPassengerLabel(
          passenger.type,
          index,
          passenger.firstName,
          passenger.lastName,
          passenger.civility
        ),
        id: passenger.id,
        linkedClientId: passenger.linkedClientId,
        isLinkedClient: passenger.isLinkedClient,
        age: passenger.age,
        firstName: passenger.firstName,
        lastName: passenger.lastName,
        civility: passenger.civility,
      };
    });
  }

  // Legacy format - convert to PassengerInfo[]
  const legacy = passengerData as LegacyPassengerDataInput;
  const passengers: PassengerInfo[] = [];

  for (let i = 0; i < legacy.adults; i++) {
    passengers.push({
      type: "adult",
      index: i,
      label: `Adulte ${i + 1}`,
    });
  }

  for (let i = 0; i < legacy.childrens; i++) {
    passengers.push({
      type: "child",
      index: i,
      label: `Enfant ${i + 1}`,
      age: legacy.childrenAges[i],
    });
  }

  for (let i = 0; i < legacy.babies; i++) {
    passengers.push({
      type: "baby",
      index: i,
      label: `Bebe ${i + 1}`,
      age: legacy.babiesAges[i],
    });
  }

  return passengers;
};

// Types pour le récapitulatif des places (SeatSummary)
export interface TransformedAssignment extends PassengerSeatAssignment {
  passengerLabel: string;
}

export interface FlightInfoSummary {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
}

export interface TransformedSelection {
  flightId: string;
  direction: "aller" | "retour";
  totalPrice: number;
  flightInfo: FlightInfoSummary;
  assignments: TransformedAssignment[];
}

export interface SeatSummaryData {
  flights: TransformedSelection[];
  transfers: TransformedSelection[];
  unassigned: PassengerInfo[];
  hasSelections: boolean;
}
