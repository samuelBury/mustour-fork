import { db } from "@/lib/database/db";
import { HotelSearchParams, HotelQueryResult } from "@/types/hotelSearch";

/**
 * Repository for hotel search queries.
 * Handles all database operations for searching hotels with availability and pricing.
 */
export const hotelSearchQueries = {
  /**
   * Fetches hotels with their pricing periods, room availability, and prices.
   * Filters by organization, location, name, and rating.
   * Only includes periods that overlap with the search dates.
   */
  async getHotelsWithPeriods(
    params: HotelSearchParams
  ): Promise<HotelQueryResult[]> {
    const checkIn = new Date(params.checkInDate);
    const checkOut = new Date(params.checkOutDate);

    return db.hosting.findMany({
      where: {
        organizationId: params.organizationId,
        ...(params.city && {
          city: { contains: params.city, mode: "insensitive" },
        }),
        ...(params.country && {
          country: { contains: params.country, mode: "insensitive" },
        }),
        ...(params.hotelName && {
          title: { contains: params.hotelName, mode: "insensitive" },
        }),
        ...(params.rating && { stars: { gte: params.rating } }),
        pricingPeriods: {
          some: {
            startDate: { lte: checkOut },
            endDate: { gte: checkIn },
          },
        },
      },
      include: {
        pricingPeriods: {
          where: {
            startDate: { lte: checkOut },
            endDate: { gte: checkIn },
          },
          include: {
            RoomAvailability: {
              where: { pricingType: "SALE", pricingDateId: null },
              include: {
                roomType: {
                  include: {
                    sections: {
                      include: { regularBeds: true, extraBeds: true },
                    },
                    equipmentOptions: true,
                  },
                },
              },
            },
            RoomPrice: {
              where: { pricingType: "SALE", pricingDateId: null },
              include: {
                ageType: true,
                roomType: { select: { id: true, name: true } },
              },
            },
            subPeriods: {
              where: {
                startDate: { lte: checkOut },
                endDate: { gte: checkIn },
              },
              include: {
                RoomPrice: {
                  where: { pricingType: "SALE" },
                  include: {
                    ageType: true,
                    roomType: { select: { id: true, name: true } },
                  },
                },
              },
            },
            pricingDates: {
              where: { pricingType: "SALE" },
              orderBy: { date: "asc" },
              include: {
                roomAvailabilities: {
                  where: { pricingType: "SALE" },
                  include: {
                    roomType: {
                      include: {
                        sections: {
                          include: { regularBeds: true, extraBeds: true },
                        },
                        equipmentOptions: true,
                      },
                    },
                  },
                },
                roomPrices: {
                  where: { pricingType: "SALE" },
                  include: {
                    ageType: true,
                    roomType: { select: { id: true, name: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ stars: "desc" }, { title: "asc" }],
    });
  },
};
