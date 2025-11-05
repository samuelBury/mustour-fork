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
