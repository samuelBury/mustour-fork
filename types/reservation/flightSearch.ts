import { z } from "zod";

export type TripType = "ALLER_SIMPLE" | "ALLER_RETOUR";

export interface FlightSearchFormData {
  departure: string;
  return: string;
  returnArrival: string;
  arrival: string;
  tripType: TripType;
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
  departureDate: string;
  returnDate: string;
}

export const flightSearchSchema = z
  .object({
    departure: z.string().optional(),
    arrival: z.string().optional(),
    tripType: z.enum(["ALLER_SIMPLE", "ALLER_RETOUR"]).optional().nullable(),
    return: z.string().optional(),
    returnArrival: z.string().optional(),
    adults: z.number().min(1, "Au moins 1 adulte est requis"),
    childrens: z
      .number()
      .min(0, "Le nombre d'enfants ne peut pas être négatif"),
    childrenAges: z.array(
      z.number().min(0).max(18, "L'âge maximum est 18 ans")
    ),
    babies: z.number().min(0, "Le nombre de bébés ne peut pas être négatif"),
    babiesAges: z.array(z.number().min(0).max(18, "L'âge maximum est 18 ans")),
    departureDate: z.string().optional(),
    returnDate: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.tripType === "ALLER_RETOUR") {
        return (
          data.returnDate &&
          data.returnDate.length > 0 &&
          data.returnDate !== ""
        );
      }
      return true;
    },
    {
      message: "La date de retour est requise pour un aller-retour",
      path: ["returnDate"],
    }
  )
  .refine(
    (data) => {
      return data.childrenAges?.length === data.childrens;
    },
    {
      message: "L'âge de chaque enfant doit être renseigné",
      path: ["childrenAges"],
    }
  )
  .refine(
    (data) => {
      return data.babiesAges?.length === data.babies;
    },
    {
      message: "L'âge de chaque bébé doit être renseigné",
      path: ["babiesAges"],
    }
  );

export type FlightSearchSchema = z.infer<typeof flightSearchSchema>;

// Critères de recherche avec organizationId et tripId optionnel
export const flightSearchCriteriaSchema = z
  .object({
    departure: z.string().optional(),
    arrival: z.string().optional(),
    tripType: z.enum(["ALLER_SIMPLE", "ALLER_RETOUR"]).optional().nullable(),
    return: z.string().optional(),
    returnArrival: z.string().optional(),
    adults: z.number().min(1, "Au moins 1 adulte est requis"),
    childrens: z
      .number()
      .min(0, "Le nombre d'enfants ne peut pas être négatif"),
    childrenAges: z.array(
      z.number().min(0).max(18, "L'âge maximum est 18 ans")
    ),
    babies: z.number().min(0, "Le nombre de bébés ne peut pas être négatif"),
    babiesAges: z.array(z.number().min(0).max(18, "L'âge maximum est 18 ans")),
    departureDate: z.string().optional(),
    returnDate: z.string().optional(),
    organizationId: z.string().min(1, "Organization ID requis"),
    tripId: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.tripType === "ALLER_RETOUR") {
        return (
          data.returnDate &&
          data.returnDate.length > 0 &&
          data.returnDate !== ""
        );
      }
      return true;
    },
    {
      message: "La date de retour est requise pour un aller-retour",
      path: ["returnDate"],
    }
  )
  .refine(
    (data) => {
      return data.childrenAges?.length === data.childrens;
    },
    {
      message: "L'âge de chaque enfant doit être renseigné",
      path: ["childrenAges"],
    }
  )
  .refine(
    (data) => {
      return data.babiesAges?.length === data.babies;
    },
    {
      message: "L'âge de chaque bébé doit être renseigné",
      path: ["babiesAges"],
    }
  );

export interface FlightSearchCriteria extends FlightSearchFormData {
  organizationId: string;
  tripId?: string;
}

// Prix d'un siège par type d'âge
export interface FlightSeatPrice {
  ageTypeId: string;
  ageTypeLabel: string;
  baseType: string;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  basePrice: number;
  tax: number;
  sellingPrice: number;
  quantityAvailable: number;
  seatClass: string;
  category: string;
}

// Prix d'un siège de transfert par type d'âge
export interface TransferSeatPrice {
  ageTypeId: string;
  ageTypeLabel: string;
  baseType: string;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  basePrice: number;
  tax: number;
  sellingPrice: number;
  quantityAvailable: number;
  seatClass: string;
  category: string;
}

// Transfert lié à un vol
export interface LinkedTransfer {
  id: string;
  transfertId: string;
  direction: "ALLER" | "RETOUR";
  departureCity: string;
  arrivalCity: string;
  departureDate: Date;
  departureTime: string;
  arrivalDate?: Date | null;
  arrivalTime?: string | null;
  transportCompany: string;
  transportNumber?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  availableSeats: number;
  prices: TransferSeatPrice[];
}

// Résultat de recherche pour un vol
export interface FlightSearchResult {
  id: string;
  departureCity: string;
  departureLocation: string;
  departureCountry?: string | null;
  departureDate: Date;
  departureTime: string;
  arrivalCity: string;
  arrivalLocation: string;
  arrivalCountry?: string | null;
  arrivalDate: Date;
  arrivalTime: string;
  transportCompany: string;
  transportNumber?: string | null;
  totalSeats?: number | null;
  availableSeats: number;
  prices: FlightSeatPrice[];
  tripId?: string | null;
  tripName?: string | null;
  direction?: "aller" | "retour" | null;
  linkedTransfers?: LinkedTransfer[];
}

// Réponse de l'API de recherche
export interface FlightSearchResponse {
  success: boolean;
  data?: {
    outbound: FlightSearchResult[];
    return?: FlightSearchResult[];
  };
  count?: number;
  error?: string;
}
