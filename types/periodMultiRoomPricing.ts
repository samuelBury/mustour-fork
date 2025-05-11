import { z } from "zod";

export interface RoomTypeFields {
  id: string;
  name: string;
  type?: string | null;
  capacity?: number | null;
  adults?: number | null;
  children?: number | null;
}

export interface AgeTypeFields {
  id: string;
  label: string;
  iconClass?: string | null;
  outsideParentRoom?: boolean | null;
}

export interface AgeTypeCombinationAgeTypeFields {
  ageTypeId: string;
  count: number;
  ageType?: AgeTypeFields;
}

export interface AgeTypeCombinationFields {
  id: string;
  name: string;
  hostingId: string;
  ageTypeCounts?: AgeTypeCombinationAgeTypeFields[];
}

// Represents the link table entries between RoomType and AgeTypeCombination
export interface AgeTypeCombinationRoomTypeLinkFields {
  id: string; // or composite key if that's the case
  ageTypeCombinationId: string;
  roomTypeId: string;
}

// This is what PricingForm.tsx expects
// Ensure this matches the props of PricingForm
export type PriceItem = {
  id?: string; // dbId if it's an existing price record
  roomTypeId?: string; // For context, not directly edited in this specific form
  subPeriodId?: string; // null for period-level pricing
  ageTypeCombinationId?: string; // The combination this price belongs to
  ageTypeId: string; // The specific age type within the combination
  position?: number; // Order if multiple of same age type (e.g. 1st child, 2nd child)
  count: number; // How many of this age type (e.g., 2 adults)
  purchasePrice: number;
  sellingPrice: number;
  ageType?: {
    // Denormalized data for display
    id?: string;
    label: string;
    iconClass?: string;
    outsideParentRoom?: boolean;
  };
};

// dans src/types/periodMultiRoomPricing.ts par exemple
export interface FrontendPricedAgeType {
  ageTypeId: string;
  count: number;
  determinedPurchasePrice: number | null;
  determinedSellingPrice: number | null;
  ageType: { id: string; label: string; iconClass?: string };
}

export interface FrontendCombination {
  id: string;
  name: string;
  ageTypes: FrontendPricedAgeType[];
  roomTypes: { roomTypeId: string }[];
  iconClass?: string;
}

// types/dtos/pricing.dto.ts

export const PriceItemSchema = z.object({
  ageTypeId: z.string(),
  purchasePrice: z.number().min(0, "Purchase price must be non-negative"),
  sellingPrice: z.number().min(0, "Selling price must be non-negative"),
  position: z.number().int().min(0, "Position must be non-negative"),
});

export type PriceItemDto = z.infer<typeof PriceItemSchema>;

export const SavePeriodBulkRoomPricesSchema = z.object({
  periodId: z.string(),
  roomTypeIds: z
    .array(z.string())
    .min(1, "At least one RoomType ID must be provided"),
  ageTypeCombinationId: z.string(),
  prices: z
    .array(PriceItemSchema)
    .min(1, "At least one price item must be provided"),
});

export type SavePeriodBulkRoomPricesDto = z.infer<
  typeof SavePeriodBulkRoomPricesSchema
>;
