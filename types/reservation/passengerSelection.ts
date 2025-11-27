import { FlightSeatPrice } from "./flightSearch";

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
}

export interface ReservationSelections {
  flights: FlightPassengerSelection[];
  transfers: FlightPassengerSelection[];
}

export interface PassengerInfo {
  type: "adult" | "child" | "baby";
  index: number;
  label: string;
  age?: number;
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
  if (label.includes("bébé") || label.includes("bebe") || label.includes("baby")) {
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

export interface PassengerDataInput {
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
}

export const createPassengerInfoList = (
  passengerData: PassengerDataInput
): PassengerInfo[] => {
  const passengers: PassengerInfo[] = [];

  for (let i = 0; i < passengerData.adults; i++) {
    passengers.push({
      type: "adult",
      index: i,
      label: `Adulte ${i + 1}`,
    });
  }

  for (let i = 0; i < passengerData.childrens; i++) {
    passengers.push({
      type: "child",
      index: i,
      label: `Enfant ${i + 1}`,
      age: passengerData.childrenAges[i],
    });
  }

  for (let i = 0; i < passengerData.babies; i++) {
    passengers.push({
      type: "baby",
      index: i,
      label: `Bebe ${i + 1}`,
      age: passengerData.babiesAges[i],
    });
  }

  return passengers;
};
