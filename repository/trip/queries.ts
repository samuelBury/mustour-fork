import { db } from "@/lib/database/db";
import {
  TripWithAllRelations,
  TemporaryProductsCollection,
} from "@/types/trip";
import { Prisma } from "@prisma/client";
import { logger } from "@/utils/logger";

// Helper function to parse temporary products JSON
function parseTemporaryProducts(json: unknown): TemporaryProductsCollection {
  try {
    if (typeof json === "string") {
      return JSON.parse(json);
    }
    if (json && typeof json === "object") {
      return json as TemporaryProductsCollection;
    }
    return { flights: [], transfers: [], accommodations: [] };
  } catch (error) {
    logger({
      message: "Error parsing temporary products",
      context: error,
    }).error();
    return { flights: [], transfers: [], accommodations: [] };
  }
}

export async function findAllTrips() {
  return db.trip.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function findTripById(id: string): Promise<TripWithAllRelations> {
  return db.trip.findUnique({
    where: { id },
    include: {
      flights: {
        include: {
          flight: {
            include: {
              seatPurchases: {
                include: {
                  seatBaggages: true,
                },
              },
              transportAgencySeats: {
                where: {
                  allocationType: "SALE",
                },
                select: {
                  quantityBase: true,
                },
              },
            },
          },
          linkedTransfers: {
            include: {
              flight: {
                include: {
                  transportAgencySeats: {
                    where: {
                      allocationType: "SALE",
                    },
                    select: {
                      quantityBase: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      transfers: {
        include: {
          flight: {
            include: {
              transportAgencySeats: {
                where: {
                  allocationType: "SALE",
                },
                select: {
                  quantityBase: true,
                },
              },
            },
          },
        },
      },
      accommodations: {
        include: {
          hosting: {
            include: {
              generalInfos: true,
            },
          },
          pricingPeriod: {
            include: {
              RoomAvailability: {
                where: {
                  pricingType: "SALE",
                },
                select: {
                  quantity: true,
                },
              },
            },
          },
          partialPricings: true,
        },
      },
      documents: true,
    },
  });
}

export async function findTripsByPage(skip: number, take: number) {
  return db.trip.findMany({
    skip,
    take,
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function countTrips() {
  return db.trip.count();
}

export async function searchTrips(query: string) {
  const searchTerm = query.toLowerCase();

  return db.trip.findMany({
    where: {
      OR: [
        { code: { contains: searchTerm, mode: "insensitive" } },
        { name: { contains: searchTerm, mode: "insensitive" } },
        { companyName: { contains: searchTerm, mode: "insensitive" } },
        { city: { contains: searchTerm, mode: "insensitive" } },
        { country: { contains: searchTerm, mode: "insensitive" } },
        { hostingName: { contains: searchTerm, mode: "insensitive" } },
        { responsibleName: { contains: searchTerm, mode: "insensitive" } },
      ],
    },
    take: 10,
  });
}

export async function getTripFlights(tripId: string) {
  return db.tripFlight.findMany({
    where: { tripId },
    orderBy: { order: "asc" },
    include: {
      flight: true, // Inclure les détails du vol
      linkedTransfers: {
        include: {
          flight: true, // Inclure les détails de l'autocar
        },
      },
    },
  });
}

export async function getTripTransfers(tripId: string) {
  return db.tripTransfer.findMany({
    where: { tripId },
    orderBy: { order: "asc" },
    include: {
      flight: true, // Inclure les détails du transfert
    },
  });
}

export async function getTripAccommodations(tripId: string) {
  return db.tripAccommodation.findMany({
    where: { tripId },
    orderBy: { order: "asc" },
    include: {
      hosting: true, // Inclure les détails de l'hébergement
      pricingPeriod: true, // Inclure les détails de la période tarifaire
      partialPricings: true, // Inclure les tarifications partielles
    },
  });
}

// Get temporary products for a trip
export async function getTemporaryProducts(
  tripId: string
): Promise<TemporaryProductsCollection> {
  const trip = await db.trip.findUnique({
    where: { id: tripId },
    select: { temporaryProducts: true },
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  return parseTemporaryProducts(trip.temporaryProducts);
}

// Récupérer les transferts liés à un vol spécifique
export async function getLinkedTransfers(tripId: string, tripFlightId: string) {
  return db.tripTransfer.findMany({
    where: {
      tripId,
      linkedFlightId: tripFlightId,
    },
    orderBy: { order: "asc" },
    include: {
      flight: {
        include: {
          transportAgencySeats: {
            where: {
              allocationType: "SALE",
              OR: [{ quantityBase: { gt: 0 } }, { quantityMax: { gt: 0 } }],
            },
            include: {
              ageType: true,
            },
          },
        },
      },
    },
  });
}

// Functions for reservation module
export async function searchActiveTrips(
  organizationId: string,
  search?: string,
  options?: {
    orderBy?: "startDate" | "createdAt";
    orderDirection?: "asc" | "desc";
    limit?: number;
  }
) {
  const {
    orderBy = "startDate",
    orderDirection = "asc",
    limit = 10,
  } = options || {};

  const whereClause: Prisma.TripWhereInput = {
    organizationId,
  };

  // Only add search conditions if search is provided and has at least 2 characters
  if (search && search.length >= 2) {
    whereClause.OR = [
      { code: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
      { city: { contains: search, mode: "insensitive" } },
    ];
  }

  return db.trip.findMany({
    where: whereClause,
    take: limit,
    orderBy: { [orderBy]: orderDirection },
  });
}

export async function getTripByIdWithDetails(
  id: string,
  organizationId: string
) {
  return db.trip.findFirst({
    where: { id, organizationId },
    include: {
      accommodations: {
        include: {
          hosting: true,
          pricingPeriod: true,
        },
      },
      flights: {
        include: {
          flight: true,
        },
      },
      transfers: {
        include: {
          flight: true,
        },
      },
    },
  });
}
