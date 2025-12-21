import { db } from "@/lib/database/db";
import { Prisma, TransportMode } from "@prisma/client";

export const searchFlight = async (
  query: string | null,
  departureCity: string | null,
  arrivalCity: string | null,
  departureDate: Date | null,
  arrivalDate: Date | null,
  departureTime: string | null,
  departureCountry: string | null,
  organizationId: string,
  excludeIds?: string[],
  departureLocation?: string | null,
  transportMode?: string | null
) => {
  const whereConditions: Prisma.FlightWhereInput = {
    organizationId,
  };

  if (excludeIds && excludeIds.length > 0) {
    whereConditions.id = {
      notIn: excludeIds,
    };
  }

  if (query) {
    whereConditions.OR = [
      { departureCity: { contains: query, mode: "insensitive" } },
      { arrivalCity: { contains: query, mode: "insensitive" } },
      { transportCompany: { contains: query, mode: "insensitive" } },
      { transportNumber: { contains: query, mode: "insensitive" } },
      { departureLocation: { contains: query, mode: "insensitive" } },
      { arrivalLocation: { contains: query, mode: "insensitive" } },
    ];
  }

  if (departureCity) {
    whereConditions.departureCity = {
      contains: departureCity,
      mode: "insensitive",
    };
  }

  if (arrivalCity) {
    whereConditions.arrivalCity = {
      contains: arrivalCity,
      mode: "insensitive",
    };
  }

  if (departureDate) {
    whereConditions.departureDate = {
      gte: departureDate,
    };
  }

  if (arrivalDate) {
    whereConditions.arrivalDate = {
      lte: arrivalDate,
    };
  }

  if (departureTime) {
    whereConditions.departureTime = {
      gte: departureTime,
    };
  }

  if (departureCountry) {
    whereConditions.departureCountry = {
      contains: departureCountry,
      mode: "insensitive",
    };
  }

  if (departureLocation) {
    whereConditions.departureLocation = {
      contains: departureLocation,
      mode: "insensitive",
    };
  }

  if (transportMode) {
    // Convertir en majuscules pour correspondre à l'enum Prisma
    whereConditions.transportMode =
      transportMode.toUpperCase() as TransportMode;
  }

  const flights = await db.flight.findMany({
    where: whereConditions,
    select: {
      id: true,
      departureCity: true,
      arrivalCity: true,
      transportCompany: true,
      transportNumber: true,
      transportMode: true,
      departureLocation: true,
      arrivalLocation: true,
      departureDate: true,
      arrivalDate: true,
      reference: true,
      driverName: true,
      driverPhone: true,
      prestationType: true,
      seatPurchases: {
        select: {
          quantity: true,
        },
      },
    },
    take: 10,
  });
  return flights;
};

export const searchAvailableFlights = async ({
  organizationId,
  tripId,
  departureCity,
  arrivalCity,
  departureDate,
  direction,
  departureAirport,
  arrivalAirport,
}: {
  organizationId: string;
  tripId?: string;
  departureCity?: string;
  arrivalCity?: string;
  departureDate?: string;
  direction?: "ALLER" | "RETOUR";
  departureAirport?: string;
  arrivalAirport?: string;
}) => {
  const whereConditions: Prisma.FlightWhereInput = {
    organizationId,
  };

  if (tripId) {
    const tripFlightConditions: Prisma.TripFlightWhereInput = {
      tripId: tripId,
    };

    if (direction) {
      tripFlightConditions.direction = direction;
    }

    whereConditions.TripFlight = {
      some: tripFlightConditions,
    };
  }

  if (departureCity) {
    whereConditions.departureCity = {
      contains: departureCity,
      mode: "insensitive",
    };
  }

  if (arrivalCity) {
    whereConditions.arrivalCity = {
      contains: arrivalCity,
      mode: "insensitive",
    };
  }

  if (departureDate) {
    // Chercher tous les vols du même jour (ignore l'heure exacte)
    const startOfDay = new Date(departureDate);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(departureDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    whereConditions.departureDate = {
      gte: startOfDay, // >= début du jour
      lte: endOfDay, // <= fin du jour
    };
  }

  if (departureAirport) {
    whereConditions.departureLocation = {
      contains: departureAirport,
      mode: "insensitive",
    };
  }

  if (arrivalAirport) {
    whereConditions.arrivalLocation = {
      contains: arrivalAirport,
      mode: "insensitive",
    };
  }

  whereConditions.transportAgencySeats = {
    some: {
      allocationType: "SALE",
      OR: [{ quantityBase: { gt: 0 } }, { quantityMax: { gt: 0 } }],
    },
  };

  // Filtrer uniquement les vols (exclure les autocars qui partagent le modèle Flight)
  whereConditions.transportMode = "FLIGHT";

  const flights = await db.flight.findMany({
    where: whereConditions,
    include: {
      transportAgencySeats: {
        where: {
          allocationType: "SALE",
        },
        include: {
          ageType: true,
        },
      },
      TripFlight: tripId
        ? {
            where: {
              tripId: tripId,
            },
            select: {
              id: true,
              tripId: true,
              direction: true,
              trip: {
                select: {
                  name: true,
                },
              },
            },
          }
        : false,
    },
    orderBy: [{ departureDate: "asc" }, { departureTime: "asc" }],
    take: 20,
  });

  return flights;
};

export const getFlightsWithPricesByIds = async (
  ids: string[],
  organizationId: string
) => {
  if (ids.length === 0) return [];

  const flights = await db.flight.findMany({
    where: {
      id: { in: ids },
      organizationId,
    },
    include: {
      transportAgencySeats: {
        where: {
          allocationType: "SALE",
        },
        include: {
          ageType: true,
        },
      },
    },
  });

  return flights;
};
