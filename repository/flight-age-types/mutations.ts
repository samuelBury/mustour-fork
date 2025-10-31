import { db } from "@/lib/database/db";

export interface FlightAgeTypeInput {
  ageTypeId: string;
  order: number;
  isActive?: boolean;
  maxAgeDeltaInMonths?: number | null;
}

export async function updateFlightAgeTypes(
  flightId: string,
  associations: FlightAgeTypeInput[]
) {
  return db.$transaction(async (tx) => {
    // Supprimer toutes les associations existantes pour ce vol
    await tx.flightAgeType.deleteMany({
      where: { flightId },
    });

    // Créer les nouvelles associations
    if (associations.length > 0) {
      await tx.flightAgeType.createMany({
        data: associations.map((assoc) => ({
          flightId,
          ageTypeId: assoc.ageTypeId,
          order: assoc.order,
          isActive: assoc.isActive ?? true,
          maxAgeDeltaInMonths: assoc.maxAgeDeltaInMonths,
        })),
      });
    }

    // Retourner les associations mises à jour
    return tx.flightAgeType.findMany({
      where: { flightId },
      include: {
        ageType: true,
      },
      orderBy: {
        order: "asc",
      },
    });
  });
}

export async function createFlightAgeType(data: {
  flightId: string;
  ageTypeId: string;
  order: number;
  isActive?: boolean;
  maxAgeDeltaInMonths?: number | null;
}) {
  return db.flightAgeType.create({
    data: {
      flightId: data.flightId,
      ageTypeId: data.ageTypeId,
      order: data.order,
      isActive: data.isActive ?? true,
      maxAgeDeltaInMonths: data.maxAgeDeltaInMonths,
    },
    include: {
      ageType: true,
      flight: true,
    },
  });
}

export async function updateFlightAgeType(
  id: string,
  data: Partial<{
    order: number;
    isActive: boolean;
    maxAgeDeltaInMonths: number | null;
  }>
) {
  return db.flightAgeType.update({
    where: { id },
    data,
    include: {
      ageType: true,
    },
  });
}

export async function deleteFlightAgeType(id: string) {
  return db.flightAgeType.delete({
    where: { id },
  });
}
