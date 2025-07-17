import { db } from "@/lib/database/db";

export async function getFlightById(flightId: string) {
  return db.flight.findUnique({
    where: { id: flightId },
  });
}

export async function getFlightAgeTypes(flightId: string) {
  return db.flightAgeType.findMany({
    where: {
      flightId,
    },
    include: {
      ageType: true,
    },
    orderBy: {
      order: "asc",
    },
  });
}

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
