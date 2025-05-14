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

export async function findTripsByPage(skip: number, take: number) {
  return db.trip.findMany({
    skip,
    take,
    orderBy: {
      createdAt: "desc",
    },
  });
}

// ... existing code ...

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

export async function countTrips() {
  return db.trip.count();
}
