import { FlightAgeTypeInput } from "@/repository/flight-age-types/mutations";
import { HostingAgeTypeInput } from "@/repository/hosting-age-types/mutations";
import { z } from "zod";

export type Hosting = {
  id: string;
  title: string;
  address: string;
  city: string;
  country: string;
  photo?: string | null;
  stars: number;
  hostingType: string;
};

export type Flight = {
  id: string;
  departureCity: string | null;
  departureCountry: string | null;
  departureLocation: string | null;
  arrivalCity: string | null;
  arrivalCountry: string | null;
  arrivalLocation: string | null;
  departureDate: Date | null;
  arrivalDate: Date | null;
  transportCompany: string | null;
  transportNumber: string | null;
  reference: string;
};

export type HostingDetailed = Hosting & {
  ageTypes: HostingAgeTypeWithAgeType[];
};

export type FlightDetailed = Flight & {
  ageTypes: FlightAgeTypeWithAgeType[];
};

export type HostingAgeTypeWithAgeType = {
  id: string;
  ageTypeId: string;
  hostingId: string;
  order: number;
  isActive: boolean;
  maxAgeDeltaInMonths?: number | null;
  createdAt: Date;
  updatedAt: Date;
  ageType: {
    id: string;
    label: string;
    minAge: number;
    maxAge: number;
    isActive: boolean;
    iconPath?: string;
    outsideParentRoom?: boolean;
    ageUnit?: "YEARS" | "MONTHS";
    maxAgeDeltaInMonths?: number | null;
  };
};

export type AgeTypeBasic = {
  id: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive: boolean;
  iconPath?: string;
  outsideParentRoom?: boolean;
  ageUnit?: "YEARS" | "MONTHS";
  maxAgeDeltaInMonths?: number | null;
};

export type EntityType = "hosting" | "flight";

export interface EntityAgeTypeWithAgeType {
  id: string;
  ageTypeId: string;
  entityId: string;
  order: number;
  isActive: boolean;
  maxAgeDeltaInMonths?: number | null;
  createdAt: Date;
  updatedAt: Date;
  ageType: AgeTypeBasic;
}

export type EntityAgeTypeInput = HostingAgeTypeInput | FlightAgeTypeInput;

export type AvailableAgeTypesResult = {
  available: AgeTypeBasic[];
  associated: HostingAgeTypeWithAgeType[] | FlightAgeTypeWithAgeType[];
};

export type FlightAgeTypeWithAgeType = {
  id: string;
  ageTypeId: string;
  flightId: string;
  order: number;
  isActive: boolean;
  maxAgeDeltaInMonths?: number | null;
  createdAt: Date;
  updatedAt: Date;
  ageType: AgeTypeBasic;
};

export const hostingAgeTypeSchema = z.object({
  ageTypeId: z.string().min(1, "L'identifiant du type d'âge est requis"),
  order: z.number().int().min(0, "L'ordre doit être un nombre positif"),
  isActive: z.boolean().default(true),
  maxAgeDeltaInMonths: z
    .number()
    .int()
    .min(0, "Le delta doit être positif ou nul")
    .optional()
    .nullable(),
});

export type HostingAgeTypeFormData = z.infer<typeof hostingAgeTypeSchema>;

export interface HostingAgeTypeManagerProps {
  hostingId: string;
  onSuccess: () => void;
}
