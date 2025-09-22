import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";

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
  departureAirport?: string | null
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
      { airline: { contains: query, mode: "insensitive" } },
      { flightNumber: { contains: query, mode: "insensitive" } },
      { departureAirport: { contains: query, mode: "insensitive" } },
      { arrivalAirport: { contains: query, mode: "insensitive" } },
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

  if (departureAirport) {
    whereConditions.departureAirport = {
      contains: departureAirport,
      mode: "insensitive",
    };
  }

  const flights = await db.flight.findMany({
    where: whereConditions,
    select: {
      id: true,
      departureCity: true,
      arrivalCity: true,
      airline: true,
      flightNumber: true,
      departureAirport: true,
      arrivalAirport: true,
      departureDate: true,
      arrivalDate: true,
      reference: true,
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
