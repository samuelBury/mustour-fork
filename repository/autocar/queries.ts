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
  departureCountry?: string | null;
  transportNumber?: string | null;
  departureTerminal?: string | null;
  departureGateTime?: string | null;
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
    departureCountry,
    transportNumber,
    departureTerminal,
    departureGateTime,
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
        { departureCountry: { contains: query, mode: "insensitive" } },
        { transportNumber: { contains: query, mode: "insensitive" } },
        { departureTerminal: { contains: query, mode: "insensitive" } },
      ];
    }

    console.log("query", query);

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

    if (departureCountry) {
      whereConditions.departureCountry = {
        contains: departureCountry,
        mode: "insensitive",
      };
    }

    if (transportNumber) {
      whereConditions.transportNumber = {
        contains: transportNumber,
        mode: "insensitive",
      };
    }

    if (departureTerminal) {
      whereConditions.departureTerminal = {
        contains: departureTerminal,
        mode: "insensitive",
      };
    }

    if (departureGateTime) {
      whereConditions.departureGateTime = {
        contains: departureGateTime,
        mode: "insensitive",
      };
    }

    console.log("whereConditions", whereConditions);

    return db.autocar.findMany({
      where: whereConditions,
      take: 10,
    });
  },
};
