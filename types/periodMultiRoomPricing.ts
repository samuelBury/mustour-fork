// types/periodMultiRoomPricing.ts

// Assuming you have base types from Prisma or a central location
// For example, if you have types like Hosting_RoomType, Hosting_AgeTypeCombination etc.
// from a generation tool or a main types file.

// These are simplified versions for the hook and component.
// Adjust them to match your actual full Prisma types.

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
