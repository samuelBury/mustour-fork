import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";
interface SearchParams {
  query?: string | null;
  organizationId: string;
  title?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  excludeIds?: string[] | undefined;
}

const hostingQueries = {
  async search({
    query,
    organizationId,
    title,
    address,
    city,
    country,
    excludeIds,
  }: SearchParams) {
    const whereConditions: Prisma.HostingWhereInput = {
      organizationId,
    };

    if (excludeIds && excludeIds.length > 0) {
      whereConditions.id = {
        notIn: excludeIds,
      };
    }

    if (query) {
      whereConditions.OR = [
        { title: { contains: query, mode: "insensitive" } },
        { address: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } },
      ];
    }

    if (title) {
      whereConditions.title = { contains: title, mode: "insensitive" };
    }

    if (address) {
      whereConditions.address = { contains: address, mode: "insensitive" };
    }

    if (city) {
      whereConditions.city = { contains: city, mode: "insensitive" };
    }

    if (country) {
      whereConditions.country = { contains: country, mode: "insensitive" };
    }

    return db.hosting.findMany({
      where: whereConditions,
      select: {
        id: true,
        title: true,
        address: true,
        city: true,
        country: true,
        postalCode: true,
        generalInfos: {
          select: {
            numberOfMaxPeople: true,
          },
        },
      },
      take: 10,
    });
  },

  async getRoomTypesByHostingId(hostingId: string) {
    return db.roomType.findMany({
      select: {
        id: true,
        name: true,
        numberOfRoomsAllocated: true,
        sections: {
          include: {
            regularBeds: true,
            extraBeds: true,
          },
        },
      },
      where: {
        hostingId,
      },
    });
  },

  async searchAvailableHotels({
    organizationId,
    checkInDate,
    checkOutDate,
    city,
    country,
    hotelName,
    rating,
  }: {
    organizationId: string;
    checkInDate: string;
    checkOutDate: string;
    city?: string;
    country?: string;
    hotelName?: string;
    rating?: number;
  }) {
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    const whereConditions: Prisma.HostingWhereInput = {
      organizationId,
      // Basic filters
      ...(city && { city: { contains: city, mode: "insensitive" } }),
      ...(country && { country: { contains: country, mode: "insensitive" } }),
      ...(hotelName && { title: { contains: hotelName, mode: "insensitive" } }),
      ...(rating && { stars: { gte: rating } }),

      // Has at least one pricing period that overlaps with the search dates
      pricingPeriods: {
        some: {
          AND: [
            { startDate: { lte: checkOut } }, // Period starts before checkout
            { endDate: { gte: checkIn } }, // Period ends after checkin
          ],
        },
      },
    };

    return db.hosting.findMany({
      where: whereConditions,
      include: {
        generalInfos: true,
        // Get basic room types info (for reference)
        roomTypes: {
          select: {
            id: true,
            name: true,
            type: true,
            maxOccupancy: true,
            adults: true,
            children: true,
            infants: true,
            description: true,
            photo: true,
          },
          orderBy: {
            name: "asc",
          },
        },
        // Get pricing periods with nested pricingDates, availabilities and prices
        pricingPeriods: {
          where: {
            AND: [
              { startDate: { lte: checkOut } },
              { endDate: { gte: checkIn } },
            ],
          },
          include: {
            // Include subPeriods with their room prices only (no availabilities, no pricingDates)
            subPeriods: {
              where: {
                AND: [
                  { startDate: { lte: checkOut } },
                  { endDate: { gte: checkIn } },
                ],
              },
              include: {
                RoomPrice: {
                  where: {
                    pricingType: "SALE",
                  },

                  include: {
                    ageType: true,
                    roomType: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
            // Include pricingDates with their availabilities and prices
            pricingDates: {
              where: {
                pricingType: "SALE",
              },
              include: {
                // Room availabilities with full room details
                roomAvailabilities: {
                  where: {
                    pricingType: "SALE",
                  },
                  include: {
                    roomType: {
                      include: {
                        sections: {
                          include: {
                            regularBeds: true,
                            extraBeds: true,
                          },
                        },
                        photos: true,
                        equipmentOptions: true,
                        options: true,
                        supplyEquipment: true,
                      },
                    },
                  },
                },
                // Room prices with age types
                roomPrices: {
                  where: {
                    pricingType: "SALE",
                  },
                  include: {
                    ageType: true,
                    ageTypeCombination: {
                      include: {
                        ageTypes: {
                          include: {
                            ageType: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
              orderBy: {
                date: "asc", // Oldest purchase date first
              },
            },
            // Include general room prices (fallback when no pricingDate-specific prices)
            RoomPrice: {
              where: {
                pricingType: "SALE",
                pricingDateId: null, // Only general prices without specific dates
              },
              include: {
                ageType: true,
                roomType: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
                ageTypeCombination: {
                  include: {
                    ageTypes: {
                      include: {
                        ageType: true,
                      },
                    },
                  },
                },
              },
            },
            // Include period-level room availabilities (fallback when no pricingDates)
            RoomAvailability: {
              where: {
                pricingType: "SALE",
                pricingDateId: null, // Only period-level availabilities
              },
              include: {
                roomType: {
                  include: {
                    sections: {
                      include: {
                        regularBeds: true,
                        extraBeds: true,
                      },
                    },
                    photos: true,
                    equipmentOptions: true,
                    options: true,
                    supplyEquipment: true,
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

// Export type for searchAvailableHotels result
export type AvailableHotelsResult = Awaited<
  ReturnType<typeof hostingQueries.searchAvailableHotels>
>;
export type AvailableHotel = AvailableHotelsResult[number];
export type PricingPeriodWithDetails = AvailableHotel["pricingPeriods"][number];

export default hostingQueries;
