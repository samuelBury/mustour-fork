import { db } from "@/lib/database/db";

export const searchFlight = async (query: string, organizationId: string) => {
  const flights = await db.flight.findMany({
    where: {
      organizationId: organizationId,
      OR: [
        { departureCity: { contains: query, mode: "insensitive" } },
        { arrivalCity: { contains: query, mode: "insensitive" } },
        { airline: { contains: query, mode: "insensitive" } },
        { flightNumber: { contains: query, mode: "insensitive" } },
        { departureAirport: { contains: query, mode: "insensitive" } },
        { arrivalAirport: { contains: query, mode: "insensitive" } },
      ],
    },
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

export const searchFlightFilter = async ({
  organizationId,
  departureCity,
  arrivalCity,
  departureDate,
  arrivalDate,
  departureTime,
  departureCountry,
}: {
  organizationId: string;
  departureCity: string;
  arrivalCity: string;
  departureDate: Date | null;
  arrivalDate: Date | null;
  departureTime: string;
  departureCountry: string;
}) => {
  const flights = await db.flight.findMany({
    where: {
      organizationId: organizationId,
      ...(departureCity
        ? {
            departureCity: {
              contains: departureCity,
              mode: "insensitive",
            },
          }
        : {}),
      ...(arrivalCity
        ? {
            arrivalCity: {
              contains: arrivalCity,
              mode: "insensitive",
            },
          }
        : {}),
      ...(departureDate
        ? {
            departureDate: {
              gte: departureDate,
            },
          }
        : {}),
      ...(arrivalDate
        ? {
            arrivalDate: {
              lte: arrivalDate,
            },
          }
        : {}),
      ...(departureTime
        ? {
            departureTime: {
              gte: departureTime,
            },
          }
        : {}),
      ...(departureCountry
        ? {
            departureCountry: {
              contains: departureCountry,
              mode: "insensitive",
            },
          }
        : {}),
    },
    select: {
      id: true,
      departureCity: true,
      arrivalCity: true,
      departureDate: true,
      arrivalDate: true,
      departureTime: true,
      departureCountry: true,
      reference: true,
      seatPurchases: {
        select: {
          quantity: true,
        },
      },
    },
  });
  return flights;
};
