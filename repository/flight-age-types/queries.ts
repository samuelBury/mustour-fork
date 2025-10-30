import { db } from "@/lib/database/db";

export const getFlights = async (
  organizationId?: string,
  searchQuery?: string
) => {
  const whereClause = {
    ...(organizationId && { organizationId }),
    ...(searchQuery && {
      OR: [
        {
          departureCity: {
            contains: searchQuery,
            mode: "insensitive" as const,
          },
        },
        {
          arrivalCity: { contains: searchQuery, mode: "insensitive" as const },
        },
        {
          departureCountry: {
            contains: searchQuery,
            mode: "insensitive" as const,
          },
        },
        {
          arrivalCountry: {
            contains: searchQuery,
            mode: "insensitive" as const,
          },
        },
        {
          transportCompany: {
            contains: searchQuery,
            mode: "insensitive" as const,
          },
        },
        {
          transportNumber: {
            contains: searchQuery,
            mode: "insensitive" as const,
          },
        },
      ],
    }),
  };

  return db.flight.findMany({
    where: whereClause,
    select: {
      id: true,
      departureCity: true,
      departureCountry: true,
      departureLocation: true,
      arrivalCity: true,
      arrivalCountry: true,
      arrivalLocation: true,
      departureDate: true,
      arrivalDate: true,
      transportCompany: true,
      transportNumber: true,
      reference: true,
    },
    orderBy: {
      departureDate: "asc",
    },
  });
};

export const getFlightById = async (id: string) => {
  return db.flight.findUnique({
    where: { id },
    include: {
      ageTypes: {
        include: {
          ageType: true,
        },
        orderBy: {
          order: "asc",
        },
      },
    },
  });
};

export const getFlightAgeTypes = async (flightId: string) => {
  return db.flightAgeType.findMany({
    where: {
      flightId,
    },
    include: {
      ageType: true,
    },
    orderBy: {
      ageType: {
        minAge: "desc",
      },
    },
  });
};

export async function getFlightAgeTypeById(id: string) {
  return db.flightAgeType.findUnique({
    where: { id },
    include: {
      ageType: true,
      flight: true,
    },
  });
}

export async function getFlightAgeTypeByFlightAndAgeType(
  flightId: string,
  ageTypeId: string
) {
  return db.flightAgeType.findUnique({
    where: {
      flightId_ageTypeId: {
        flightId,
        ageTypeId,
      },
    },
    include: {
      ageType: true,
    },
  });
}

export async function getActiveFlightAgeTypes(flightId: string) {
  return db.flightAgeType.findMany({
    where: {
      flightId,
      isActive: true,
    },
    include: {
      ageType: true,
    },
    orderBy: {
      order: "asc",
    },
  });
}
