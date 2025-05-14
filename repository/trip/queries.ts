import { db } from "@/lib/database/db";

export async function findAllTrips() {
  return db.trip.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function findTripById(id: string) {
  return db.trip.findUnique({
    where: { id },
  });
}
