import { z } from "zod";
import { RoomTypeFormData } from "./hosting";
import { AgeTypeBasic } from "./hosting-age-types";
import {
  AgeType,
  AgeTypeCombination,
  AgeTypeCombinationAgeType,
  RoomType,
  AgeTypeCombinationRoomType,
  Prisma,
  RoomPrice,
} from "@prisma/client";

export const ageTypeCombinationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Le nom de la combinaison est requis"),
  hostingId: z.string(),
  ageTypeIds: z
    .array(z.string())
    .min(1, "Au moins un type d'âge doit être sélectionné"),
  roomTypeIds: z
    .array(z.string())
    .min(1, "Au moins une chambre doit être sélectionnée"),
  isActive: z.boolean().default(true),
});

// Type pour une combinaison de types d'âge à partir du schéma
export type AgeTypeCombinationFormData = z.infer<
  typeof ageTypeCombinationSchema
>;

// Type pour une combinaison avec les données complètes (utilisé pour afficher les détails)
export interface AgeTypeCombinationWithDetails {
  id: string;
  name: string;
  hostingId: string;
  ageTypes: AgeTypeBasic[];
  roomTypes: RoomTypeFormData[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// Type pour l'étape 1 du processus de création (sélection des types d'âge)
export interface AgeTypeSelectionFormData {
  selectedAgeTypeIds: string[];
}

// Type pour l'étape 2 du processus de création (association des chambres)
export interface RoomTypeSelectionFormData {
  selectedRoomTypeIds: string[];
}

export interface AgeTypeItem {
  ageTypeId: string;
  count: number;
  ageType: AgeType;
}

export interface CombinationWithDetails
  extends Prisma.AgeTypeCombinationGetPayload<{
    include: {
      ageTypes: { include: { ageType: true } };
      roomTypes: { include: { roomType: true } };
    };
  }> {}

// Interface qui correspond au type PriceData de usePricing.ts
export interface PriceData {
  id?: string;
  roomTypeId?: string;
  subPeriodId?: string;
  ageTypeCombinationId?: string;
  ageTypeId: string;
  position?: number;
  count: number;
  purchasePrice: number;
  sellingPrice: number;
  ageType?: {
    id?: string;
    label: string;
    iconClass?: string;
    outsideParentRoom?: boolean;
  };
}

export type BaseAgeTypeLink = AgeTypeCombinationAgeType & {
  ageType: AgeType;
};

export type PricedAgeTypeLink = BaseAgeTypeLink & {
  determinedPurchasePrice: number;
  determinedSellingPrice: number;
};

export type BaseCombinationWithDetails = AgeTypeCombination & {
  ageTypes: BaseAgeTypeLink[];
  roomTypes: (AgeTypeCombinationRoomType & { roomType: RoomType })[];
  RoomPrice?: RoomPrice[];
};

export type CombinationWithPricedAgeTypes = Omit<
  BaseCombinationWithDetails,
  "ageTypes"
> & {
  ageTypes: PricedAgeTypeLink[];
};

export interface AgeTypeCombinationAndDetails {
  id: string;
  name: string;
  ageTypes: AgeTypeItem[];
  roomTypes: Array<{
    roomTypeId: string;
    roomType: {
      id: string;
      name: string;
    };
  }>;
  RoomPrice: RoomPrice[];
}

export interface PriceWithAgeType extends RoomPrice {
  ageType: AgeType | null;
}
