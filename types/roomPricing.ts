import { z } from "zod";

// Schéma pour un prix unitaire
export const roomPriceSchema = z.object({
  id: z.string().optional(),
  roomTypeId: z.string(),
  subPeriodId: z.string(),
  ageTypeCombinationId: z.string(),
  ageTypeId: z.string(),
  position: z.number().int().min(0),
  purchasePrice: z.number().min(0),
  sellingPrice: z.number().min(0),
});

// Schéma pour un ensemble de prix à sauvegarder
export const roomPricesSubmitSchema = z.object({
  prices: z.array(roomPriceSchema),
});

// Types inférés des schémas
export type RoomPrice = z.infer<typeof roomPriceSchema>;
export type RoomPricesSubmit = z.infer<typeof roomPricesSubmitSchema>;

// Type pour les prix avec informations sur les types d'âge
export interface RoomPriceWithDetails extends RoomPrice {
  ageType?: {
    id: string;
    label: string;
    minAge: number;
    maxAge: number;
    iconClass?: string;
  };
  ageTypeCombination?: {
    id: string;
    name: string;
  };
}

// Type pour les combinaisons d'âge avec informations sur les types d'âge
export interface AgeTypeCombinationForPricing {
  id: string;
  name: string;
  ageTypes: Array<{
    ageTypeId: string;
    count: number;
    ageType: {
      id: string;
      label: string;
      minAge: number;
      maxAge: number;
      iconClass?: string;
    };
  }>;
}
