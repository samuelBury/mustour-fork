import { MealType, AgeType } from "@prisma/client";
import { z } from "zod";

export interface MealData {
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

export interface AgeTypeMeals {
  [mealType: string]: MealData;
}

export interface RestorationFormData {
  data: {
    [ageTypeId: string]: AgeTypeMeals;
  };
  halfBoardVariant?: string;
  restorationType?: string;
}

// Type pour la création ou la mise à jour des repas par défaut
export interface MealDefaultCreateInput {
  pricingPeriodId: string;
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

// Types pour le nouveau système avec RestorationLine
export interface RestorationLineWithMeals {
  id: string;
  type: string;
  label: string;
  pricingPeriodId?: string | null;
  pricingSubPeriodId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  meals: RestorationMealWithRelations[];
}

export interface RestorationMealWithRelations {
  id: string;
  restorationLineId: string;
  ageTypeId: string;
  mealTypeId: string;
  buyingPrice: number;
  sellingPrice: number;
  createdAt: Date;
  updatedAt: Date;
  ageType: AgeType;
  mealType: MealType;
}

// Anciens types pour compatibilité
export interface MealDefaultWithRelations {
  id: string;
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
  mealType: MealType;
  ageType: {
    id: string;
    label: string;
  };
}

export type MergedMealPrice = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  // prix « par défaut »
  buyingPrice?: number;
  sellingPrice?: number;
  // override de sous-période
  price?: number;
  chargeCount?: number;
  isOverride: boolean;
};

export type MealDefaultDTO = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number;
  sellingPrice?: number;
  mealType?: MealType;
};

export type MealOverrideDTO = {
  ageTypeId: string;
  mealTypeId: string;
  included: boolean;
  buyingPrice?: number;
  sellingPrice?: number;
  mealType?: MealType;
};

const mealItemSchema = z.object({
  included: z.boolean().optional(),
  buyingPrice: z.number().optional().nullable(),
  sellingPrice: z.number().nullable().optional(),
});

// Schéma de validation pour les données de formulaire de repas
const mealFormDataSchema = z.record(
  z.string(), // ageTypeId
  z.record(
    z.string(), // mealTypeName
    mealItemSchema
  )
);

// Schéma pour la sauvegarde des repas
export const saveMealDefaultsSchema = z.object({
  periodId: z.string().optional(),
  subPeriodId: z.string().optional(),
  formData: mealFormDataSchema,
  halfBoardVariant: z.string().optional(),
  restorationType: z.string().optional(),
});

// Format frontend pour compatibilité avec le hook existant
export interface FrontendRestorationLine {
  id: string;
  type: string;
  label: string;
  meals: Record<string, Record<string, MealData>>;
}

export interface AgeTypeFormData {
  id: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive: boolean;
  iconClass?: string;
  baseType: string;
  outsideParentRoom?: boolean;
}

export interface RoomType {
  id: string;
  name: string;
  type?: string;
  capacity?: number;
  maxOccupancy?: number;
  adults?: number;
  children?: number;
}

// Schéma Zod pour validation
export const ageTypePriceSchema = z.object({
  ageTypeId: z.string().min(1, "Type d'âge requis"),
  price: z.number().min(0, "Le prix doit être positif"),
  position: z.number().min(1),
});

export const roomPricingSchema = z.object({
  roomId: z.string().min(1, "ID de chambre requis"),
  basePrice: z.number().min(0, "Le prix de base doit être positif"),
  minimumPrice: z.number().min(0, "Le prix minimum doit être positif"),
  ageTypePrices: z.array(ageTypePriceSchema),
});

export const roomsPricingFormSchema = z.object({
  hostingId: z.string().min(1),
  periodId: z.string().optional().nullable(),
  subPeriodId: z.string().optional().nullable(),
  roomsPricing: z.array(roomPricingSchema),
});

export type RoomPricingFormData = z.infer<typeof roomsPricingFormSchema>;
export type RoomPricing = z.infer<typeof roomPricingSchema>;
export type AgeTypePrice = z.infer<typeof ageTypePriceSchema>;

export interface RoomPricingApiResponse {
  rooms: RoomType[];
  ageTypes: AgeType[];
  roomsPricing: RoomPricing[];
}

export interface RoomPricingApiRequest {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  roomsPricing: RoomPricing[];
}

// Types centralisés pour RoomPricing Components
export interface AgeTypeWithIndex {
  ageTypePrice: AgeTypePrice;
  index: number;
  ageType?: AgeTypeFormData;
}

export interface OrganizedAgeTypes {
  adultTypes: AgeTypeWithIndex[];
  regularTypes: AgeTypeWithIndex[];
  outsideParentRoomTypes: AgeTypeWithIndex[];
}

// Types de fonctions callback centralisés
export type OnRemoveCallback = (
  roomIndex: number,
  ageTypeIndex: number
) => void;
export type OnUpdatePriceCallback = (
  roomIndex: number,
  ageTypeIndex: number,
  price: number
) => void;
export type OnAddAgeTypeCallback = (ageTypeId: string) => void;
export type GetAgeTypeLabelCallback = (
  ageType: AgeTypeFormData,
  roomPricing: RoomPricing,
  currentIndex: number
) => string | null;

// Props interfaces centralisées
export interface AgeTypeFieldProps {
  item: AgeTypeWithIndex;
  isAdult?: boolean;
  roomIndex: number;
  control: any; // Control<FieldValues> from react-hook-form
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onRemove: OnRemoveCallback;
  onUpdatePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  canRemove: boolean;
}

export interface AddButtonProps {
  onAdd: OnAddAgeTypeCallback;
  ageTypes: AgeTypeFormData[];
}

export interface AgeTypeSectionProps {
  title: string;
  items: AgeTypeWithIndex[];
  isVertical?: boolean;
  showAddButton?: boolean;
  roomIndex: number;
  control: any; // Control<FieldValues> from react-hook-form
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onAdd?: OnAddAgeTypeCallback;
  onRemove: OnRemoveCallback;
  onUpdatePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  isAdult?: boolean;
  canRemove: boolean;
}

export interface MessageDisplayProps {
  message: { type: "error" | "success"; text: string } | null;
}

export interface RoomPricingCardProps {
  room: { id: string; name: string };
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  control: any; // Control<FieldValues> from react-hook-form
  roomsPricing: RoomPricing[];
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId?: string) => void;
  removeAgeType: OnRemoveCallback;
  updateAgeTypePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

export interface RoomCardProps {
  room: { id: string; name: string; adults?: number; children?: number };
  roomPricing?: RoomPricing;
  isInitialized: boolean;
  ageTypes: AgeTypeFormData[];
  control: any; // Control<FieldValues> from react-hook-form
  roomsPricing: RoomPricing[];
  onInitialize: (roomId: string) => void;
  onRemove: (roomId: string) => void;
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId?: string) => void;
  removeAgeType: OnRemoveCallback;
  updateAgeTypePrice: OnUpdatePriceCallback;
  updateAgeTypeSelection: (
    roomIndex: number,
    ageTypeIndex: number,
    ageTypeId: string
  ) => void;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

export interface RoomPricingSimpleProps {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  periodName?: string;
}
