import { z } from "zod";
import { Control, UseFormSetValue } from "react-hook-form";
import { PricingType } from "@prisma/client";

export interface AgeTypeFormData {
  id: string;
  label: string;
  minAge: number;
  maxAge: number;
  isActive: boolean;
  iconPath?: string;
  baseType: string;
  outsideParentRoom?: boolean;
  displayLabel?: string;
  ageUnit?: "YEARS" | "MONTHS";
  includeAgeRange?: boolean;
  isSingleRoom?: boolean;
}

export interface RoomPricingMode {
  type: "single" | "bulk";
  roomIds: string[];
}

export interface RoomType {
  totalRooms: number;
  id: string;
  name: string;
  type?: string;
  capacity?: number;
  maxOccupancy?: number;
  adults?: number;
  children?: number;
  infants?: number;
  photo?: string;
}

// Schéma Zod pour validation des prix par type d'âge
export const ageTypePriceSchema = z.object({
  id: z.string().optional(),
  ageTypeId: z.string().min(1, "Type d'âge requis"),
  price: z.number().min(0, "Le prix ne peut pas être négatif").default(0),
  position: z.number().min(1).default(1),
  singleRoomSupplement: z.number().min(0).optional(),
  singleRoomFixedSupplement: z.number().min(0).optional(),
});

// Schéma Zod pour validation du pricing d'une chambre
export const roomPricingSchema = z.object({
  roomId: z.string().min(1, "ID de chambre requis"),
  basePrice: z
    .number()
    .min(0, "Le prix de base ne peut pas être négatif")
    .default(0),
  minimumPrice: z
    .number()
    .min(0, "Le prix minimum ne peut pas être négatif")
    .default(0),
  ageTypePrices: z
    .array(ageTypePriceSchema)
    .min(1, "Au moins un type d'âge est requis"),
});

// Schéma principal pour le formulaire de pricing des chambres
export const roomsPricingFormSchema = z.object({
  hostingId: z.string().min(1),
  periodId: z.string().optional().nullable(),
  subPeriodId: z.string().optional().nullable(),
  pricingType: z.enum(["PURCHASE", "SALE", "ALLOTMENT"]),
  pricingDateId: z.string().optional().nullable(), // Générique pour purchase et allotment
  pricingDate: z.string().optional().nullable(), // Générique pour purchase et allotment
  // Gardé pour compatibilité
  roomsPricing: z.array(roomPricingSchema),
});

export type RoomPricingFormData = z.infer<typeof roomsPricingFormSchema>;
export type RoomPricing = z.infer<typeof roomPricingSchema>;
export type AgeTypePrice = z.infer<typeof ageTypePriceSchema>;

export interface RoomPricingApiResponse {
  rooms: RoomType[];
  ageTypes: AgeTypeFormData[];
  roomsPricing: RoomPricing[];
}

export interface RoomPricingApiRequest {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  pricingType: "PURCHASE" | "SALE" | "ALLOTMENT";
  pricingDateId?: string; // Générique pour purchase et allotment
  pricingDate?: Date | string; // Générique pour purchase et allotment
  // Gardé pour compatibilité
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
export type OnAddAgeTypeCallback = (
  ageTypeId: string,
  position?: number
) => void;
export type GetAgeTypeLabelCallback = (
  ageType: AgeTypeFormData,
  roomPricing: RoomPricing,
  currentIndex: number
) => string | null;

export type GetAgeTypePositionCallback = (
  ageTypeId: string,
  roomPricing: RoomPricing,
  currentIndex: number
) => number;

// Props interfaces centralisées
export interface AgeTypeFieldProps {
  item: AgeTypeWithIndex;
  isAdult?: boolean;
  roomIndex: number;
  control: Control<RoomPricingFormData>;
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onRemove: OnRemoveCallback;
  onUpdatePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  canRemove: boolean;
}

export interface AddButtonProps {
  position?: number;
  onAdd: OnAddAgeTypeCallback;
  ageTypes: AgeTypeFormData[];
  isRelatedAgeType?: boolean;
}

export interface AgeTypeSectionProps {
  items: AgeTypeWithIndex[];
  isVertical?: boolean;
  showAddButton?: boolean;
  roomIndex: number;
  control: Control<RoomPricingFormData>;
  roomPricing: RoomPricing;
  ageTypes: AgeTypeFormData[];
  onAdd?: OnAddAgeTypeCallback;
  onRemove: OnRemoveCallback;
  onUpdatePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  getAgeTypePosition?: GetAgeTypePositionCallback;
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
  control: Control<RoomPricingFormData>;
  roomsPricing: RoomPricing[];
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId?: string) => void;
  removeAgeType: OnRemoveCallback;
  updateAgeTypePrice: OnUpdatePriceCallback;
  getAgeTypeLabel: GetAgeTypeLabelCallback;
  getAgeTypePosition?: GetAgeTypePositionCallback;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

export interface RoomCardProps {
  room: { id: string; name: string; adults?: number; children?: number };
  roomPricing?: RoomPricing;
  isInitialized: boolean;
  ageTypes: AgeTypeFormData[];
  control: Control<RoomPricingFormData>;
  roomsPricing: RoomPricing[];
  onInitialize: (roomId: string) => void;
  onRemove: (roomId: string) => void;
  onSelect?: (roomId: string) => void;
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
  getAgeTypePosition?: GetAgeTypePositionCallback;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

export interface RoomPricingSimpleProps {
  hostingId: string;
  periodId?: string;
  subPeriodId?: string;
  periodName?: string;
  pricingType?: PricingType;
}

export type Room = {
  id?: string;
  roomTypeId: string;
  quantity: number;
  price: number;
  basePrice: number;
  minimumPrice: number;
  adults?: number;
  children?: number;
  infants?: number;
  totalRooms?: number;
  photo?: string;
  ageTypePrices?: {
    id?: string;
    ageTypeId: string;
    price: number;
    position: number;
  }[];
};

// Interface pour une date de prix (transaction d'allotement)
export interface AllotmentPriceDate {
  id?: string;
  dateId?: string;
  date: Date; // Date de la transaction (par défaut: aujourd'hui)
  selectedRoomIds?: string[]; // Chambres sélectionnées lors de cette transaction
  rooms?: Room[]; // Détails des chambres avec prix
}

// Interface pour les allotements de chambres
export interface AllotmentSubPeriod {
  id?: string;
  startDate: Date;
  endDate: Date;
  priceDates: AllotmentPriceDate[]; // Historique des transactions d'allotement
}

export interface AllotmentData {
  id?: string;
  companyName: string;
  companyId?: string;
  subPeriods: AllotmentSubPeriod[];
  // Erreurs de validation
  companyNameError?: string;
}

// Schéma Zod pour validation des allotments
export const allotmentRoomSchema = z.object({
  roomTypeId: z.string().min(1, "ID de type de chambre requis"),
  quantity: z.number().min(0, "La quantité doit être positive"),
  price: z.number().min(0, "Le prix doit être positif"),
});

// Schéma pour une date de prix (transaction d'allotement)
export const allotmentPriceDateSchema = z.object({
  id: z.string().optional(),
  date: z.union([z.string().transform((str) => new Date(str)), z.date()]),
  selectedRoomIds: z.array(z.string()).optional(),
  rooms: z.array(allotmentRoomSchema).optional(),
});

export const allotmentSubPeriodSchema = z
  .object({
    startDate: z.union([
      z.string().transform((str) => new Date(str)),
      z.date(),
    ]),
    endDate: z.union([z.string().transform((str) => new Date(str)), z.date()]),
    priceDates: z.array(allotmentPriceDateSchema).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "La date de fin doit être supérieure ou égale à la date de début",
    path: ["endDate"],
  });

export const allotmentSchema = z.object({
  id: z.string().optional(),
  companyName: z.string().min(1, "Le nom de la compagnie est requis"),
  companyId: z.string().optional().nullable(),
  subPeriods: z.array(allotmentSubPeriodSchema),
});

export const allotmentsArraySchema = z
  .object({
    allotments: z.array(allotmentSchema),
    // Données existantes pour validation croisée
    existingAvailabilities: z
      .array(
        z.object({
          roomTypeId: z.string(),
          quantity: z.number(),
          pricingType: z.enum(["PURCHASE", "SALE", "ALLOTMENT"]),
          allotmentId: z.string().optional(),
        })
      )
      .optional()
      .default([]),
    availableRooms: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          maxQuantity: z.number(),
          totalRooms: z.number().optional(),
        })
      )
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    // Validation du double booking entre SALE et ALLOTMENT
    data.allotments.forEach((allotment, allotmentIndex) => {
      allotment.subPeriods.forEach((subPeriod, subPeriodIndex) => {
        // Parcourir toutes les dates de prix dans la sous-période
        subPeriod.priceDates?.forEach((priceDate, priceDateIndex) => {
          priceDate.rooms?.forEach((room, roomIndex) => {
            // Trouver les disponibilités existantes en SALE pour cette chambre
            const existingSale = data.existingAvailabilities.find(
              (existing) =>
                existing.roomTypeId === room.roomTypeId &&
                existing.pricingType === "SALE"
            );

            // Calculer les allotments existants AUTRES que celui en cours de validation
            const otherAllotments = data.existingAvailabilities.filter(
              (existing) =>
                existing.roomTypeId === room.roomTypeId &&
                existing.pricingType === "ALLOTMENT" &&
                existing.allotmentId !== allotment.id
            );

            // Calculer aussi les autres allotments dans le formulaire courant
            // (seulement les nouveaux, pas ceux qui existent déjà en base)
            const otherCurrentAllotments = data.allotments
              .filter((_, index) => index !== allotmentIndex)
              .filter((otherAllotment) => !otherAllotment.id) // Exclure les allotments existants
              .flatMap((otherAllotment) =>
                otherAllotment.subPeriods.flatMap(
                  (otherSubPeriod) =>
                    otherSubPeriod.priceDates?.flatMap(
                      (priceDate) =>
                        priceDate.rooms?.filter(
                          (otherRoom) =>
                            otherRoom.roomTypeId === room.roomTypeId
                        ) || []
                    ) || []
                )
              );

            // Trouver les infos de la chambre disponible
            const roomInfo = data.availableRooms.find(
              (r) => r.id === room.roomTypeId
            );
            const totalRooms = roomInfo?.totalRooms || 0;

            if (totalRooms > 0) {
              const saleQuantity = existingSale?.quantity || 0;
              const otherAllotmentsQuantity = otherAllotments.reduce(
                (sum, existing) => sum + existing.quantity,
                0
              );
              const otherCurrentAllotmentsQuantity =
                otherCurrentAllotments.reduce(
                  (sum, otherRoom) => sum + otherRoom.quantity,
                  0
                );

              const totalUsed =
                room.quantity +
                saleQuantity +
                otherAllotmentsQuantity +
                otherCurrentAllotmentsQuantity;

              if (totalUsed > totalRooms) {
                const currentlyUsed =
                  saleQuantity +
                  otherAllotmentsQuantity +
                  otherCurrentAllotmentsQuantity;
                const available = totalRooms - currentlyUsed;

                let message = `Quantité invalide : ${available} chambre${
                  available !== 1 ? "s" : ""
                } disponible${available !== 1 ? "s" : ""}`;
                if (
                  saleQuantity > 0 ||
                  otherAllotmentsQuantity + otherCurrentAllotmentsQuantity > 0
                ) {
                  message += ` sur ${totalRooms} (`;
                  const parts = [];
                  if (saleQuantity > 0) {
                    parts.push(`${saleQuantity} en vente`);
                  }
                  if (
                    otherAllotmentsQuantity + otherCurrentAllotmentsQuantity >
                    0
                  ) {
                    parts.push(
                      `${
                        otherAllotmentsQuantity + otherCurrentAllotmentsQuantity
                      } en allotement`
                    );
                  }
                  message += parts.join(", ") + ")";
                }

                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  message,
                  path: [
                    "allotments",
                    allotmentIndex,
                    "subPeriods",
                    subPeriodIndex,
                    "priceDates",
                    priceDateIndex,
                    "rooms",
                    roomIndex,
                    "quantity",
                  ],
                });
              }
            }
          });
        });
      });
    });
  });

export type AllotmentRoomData = z.infer<typeof allotmentRoomSchema>;
export type AllotmentPriceDateData = z.infer<typeof allotmentPriceDateSchema>;
export type AllotmentSubPeriodData = z.infer<typeof allotmentSubPeriodSchema>;
export type AllotmentValidationData = z.infer<typeof allotmentsArraySchema>;

export const isChild = (ageType: AgeTypeFormData): boolean => {
  return ageType.baseType === "enfant" || ageType.baseType === "bébé";
};

// Types pour le nouveau système de tableau de tarification
export interface PricingTableRow {
  id: string;
  ageTypeId: string | null;
  positions: { [key: number]: number }; // position -> price
  singleRoomSupplements: { [key: number]: number }; // position -> supplement %
  singleRoomFixedSupplements: { [key: number]: number }; // position -> fixed supplement
}

export interface PricingTableData {
  adults: PricingTableRow[];
  children: PricingTableRow[];
  childrenOutside: PricingTableRow[]; // Enfants hors chambre parents
  babies: PricingTableRow[];
}

// Types pour la gestion des dates de tarification (achat et allotement)
export interface PricingDate {
  id?: string;
  date: Date;
  isActive: boolean;
  hasData?: boolean;
  type: "purchase" | "allotment";
  readonly?: boolean;
}

// Alias pour compatibilité arrière (temporaire)
export type PurchaseDate = PricingDate;

/**
 * Structure pour stocker les sélections de chambres par date
 * Préparé pour l'API backend qui recevra ces données
 */
export interface DateRoomSelections {
  dateId: string;
  date: Date;
  selectedRoomIds: string[];
}

/**
 * Map des sélections de chambres indexées par dateId
 */
export type RoomSelectionsByDate = Record<string, string[]>;

export interface PricingBatch {
  id: string;
  pricingDate: Date;
  periodId?: string;
  subPeriodId?: string;
  roomsPricing: RoomPricing[];
  pricingType: "PURCHASE" | "SALE" | "ALLOTMENT";
  quantity?: number;
  partnerId?: string; // Pour les allotements
}

// Alias pour compatibilité arrière (temporaire)
export type PurchaseBatch = PricingBatch;

// Type for preloaded purchase pricing state
export interface PreloadPurchasePricingState {
  purchaseDates: Record<string, PreloadedDatePricing>; // Key: ISO date string
  summary: {
    totalDates: number;
    loadedDates: number;
    datesWithData: number;
    totalRooms: number;
    totalAgeTypes: number;
  };
  isLoading: boolean;
  isPreloadComplete: boolean;
  error?: string;
}

export interface PreloadedDatePricing {
  date: string;
  pricingDateId: string;
  hasData: boolean;
  rooms: Array<{
    roomId: string;
    roomName: string;
    basePrice: number;
    minimumPrice: number;
    ageTypePrices: Array<{
      ageTypeId: string;
      ageTypeName: string;
      position: number;
      price: number;
    }>;
  }>;
  isLoaded: boolean;
  error?: string;
}

export interface PricingFormProps {
  ageTypes: AgeTypeFormData[];
  roomsPricing: RoomPricing[];
  control: Control<RoomPricingFormData>;
  setValue: UseFormSetValue<RoomPricingFormData>;
  actions: {
    updateBasePrice: (roomId: string, price: number) => void;
    updateMinimumPrice: (roomId: string, price: number) => void;
    addAgeType: (roomIndex: number, ageTypeId?: string) => void;
    removeAgeType: (roomIndex: number, ageTypeIndex: number) => void;
    updateAgeTypePrice: (
      roomIndex: number,
      ageTypeIndex: number,
      price: number
    ) => void;
  };
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string | null;
  getAgeTypePosition: (
    ageTypeId: string,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => number;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
  purchasePricingData?: PreloadPurchasePricingState;
  currentDate?: Date | string;
  pricingType?: PricingType;
}
