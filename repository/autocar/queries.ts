import { db } from "@/lib/database/db";

interface SearchParams {
  query?: string | null;
  organizationId: string;
  departureCity?: string | null;
  arrivalCity?: string | null;
  departureDate?: string | null;
  arrivalDate?: string | null;
  company?: string | null;
  autocarNumber?: string | null;
  excludeIds?: string[] | undefined;
}

export default {
  async search({
    query,
    organizationId,
    departureCity,
    arrivalCity,
    departureDate,
    arrivalDate,
    company,
    autocarNumber,
    excludeIds,
  }: SearchParams) {
    const whereConditions: any = {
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
        { company: { contains: query, mode: "insensitive" } },
        { autocarNumber: { contains: query, mode: "insensitive" } },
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
      whereConditions.departureDate = { gte: new Date(departureDate) };
    }

    if (arrivalDate) {
      whereConditions.arrivalDate = { lte: new Date(arrivalDate) };
    }

    if (company) {
      whereConditions.company = { contains: company, mode: "insensitive" };
    }

    if (autocarNumber) {
      whereConditions.autocarNumber = {
        contains: autocarNumber,
        mode: "insensitive",
      };
    }

    return db.autocar.findMany({
      where: whereConditions,
      take: 10,
    });
  },
};
