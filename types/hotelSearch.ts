import { Prisma } from "@prisma/client";

// =============================================================================
// Search Parameters
// =============================================================================

export interface HotelSearchParams {
  organizationId: string;
  checkInDate: string;
  checkOutDate: string;
  city?: string;
  country?: string;
  hotelName?: string;
  rating?: number;
}

// =============================================================================
// Result Types
// =============================================================================

export interface RoomPrice {
  ageTypeId: string;
  ageTypeName: string;
  minAge: number;
  maxAge: number;
  ageUnit: string;
  pricePerNight: number;
  position: number;
  outsideParentRoom: boolean;
  isSingleRoom?: boolean;
  singleRoomSupplement?: number;
  singleRoomFixedSupplement?: number;
  baseAdultPrice?: number;
}

export interface RoomWithPrices {
  id: string;
  name: string;
  type?: string;
  capacity: number;
  maxOccupancy?: number;
  adults?: number;
  children?: number;
  infants?: number;
  size?: number;
  photo?: string;
  view?: string;
  equipmentOptions: Array<{ code: string; label: string }>;
  quantity: number;
  pricingDateId?: string;
  pricingDate?: Date;
  prices: RoomPrice[];
}

export interface HotelWithRooms {
  id: string;
  title: string;
  address?: string;
  city?: string;
  country?: string;
  stars?: number;
  photo?: string;
  rooms: RoomWithPrices[];
}

// =============================================================================
// Internal Types for Prisma
// =============================================================================

export interface RoomTypeLike {
  id: string;
  name: string | null;
  type?: string | null;
  size?: number | null;
  photo?: string | null;
  maxOccupancy?: number | null;
  adults?: number | null;
  children?: number | null;
  infants?: number | null;
  sections: Array<{
    view?: string | null;
    regularBeds: Array<{
      bedCount: number | null;
      adultCount: number | null;
      childCount: number | null;
    }>;
    extraBeds: Array<{
      bedCount: number | null;
      adultCount: number | null;
      childCount: number | null;
    }>;
  }>;
  equipmentOptions?: Array<{
    name: string;
    value: boolean | null;
  }> | null;
}

// =============================================================================
// Prisma Query Result Type
// =============================================================================

export type HotelQueryResult = Prisma.HostingGetPayload<{
  include: {
    pricingPeriods: {
      include: {
        RoomAvailability: {
          include: {
            roomType: {
              include: {
                sections: {
                  include: {
                    regularBeds: true;
                    extraBeds: true;
                  };
                };
                equipmentOptions: true;
              };
            };
          };
        };
        RoomPrice: {
          include: {
            ageType: true;
            roomType: true;
          };
        };
        subPeriods: {
          include: {
            RoomPrice: {
              include: {
                ageType: true;
                roomType: true;
              };
            };
          };
        };
        pricingDates: {
          include: {
            roomAvailabilities: {
              include: {
                roomType: {
                  include: {
                    sections: {
                      include: {
                        regularBeds: true;
                        extraBeds: true;
                      };
                    };
                    equipmentOptions: true;
                  };
                };
              };
            };
            roomPrices: {
              include: {
                ageType: true;
                roomType: true;
              };
            };
          };
        };
      };
    };
  };
}>;
