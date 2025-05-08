import type { RoomTypeFields } from "@/types/periodMultiRoomPricing";
import type {
  RoomPrice,
  AgeTypeCombination,
  AgeTypeCombinationAgeType,
  AgeType,
} from "@prisma/client";

export interface PricedAgeTypeInCombination {
  ageTypeId: string;
  ageTypeName: string;
  count: number;
  purchasePrice: number | null;
  sellingPrice: number | null;
}

export interface PricedCombinationInRoomType {
  id: string; // combinationId
  name: string;
  ageTypePrices: PricedAgeTypeInCombination[];
}

export interface RoomTypeWithPricingDetails extends RoomTypeFields {
  combinations: PricedCombinationInRoomType[];
}

export type RoomPriceWithDetails = RoomPrice & {
  ageTypeCombination:
    | (AgeTypeCombination & {
        ageTypes: Array<
          AgeTypeCombinationAgeType & {
            ageType: AgeType;
          }
        >;
      })
    | null;
  ageType: AgeType | null;
};
