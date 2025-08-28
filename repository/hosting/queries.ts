import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";
interface SearchParams {
  query?: string | null;
  organizationId: string;
  title?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  excludeIds?: string[] | undefined;
}

export default {
  async search({
    query,
    organizationId,
    title,
    address,
    city,
    country,
    excludeIds,
  }: SearchParams) {
    const whereConditions: Prisma.HostingWhereInput = {
      organizationId,
    };

    if (excludeIds && excludeIds.length > 0) {
      whereConditions.id = {
        notIn: excludeIds,
      };
    }

    if (query) {
      whereConditions.OR = [
        { title: { contains: query, mode: "insensitive" } },
        { address: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } },
      ];
    }

    if (title) {
      whereConditions.title = { contains: title, mode: "insensitive" };
    }

    if (address) {
      whereConditions.address = { contains: address, mode: "insensitive" };
    }

    if (city) {
      whereConditions.city = { contains: city, mode: "insensitive" };
    }

    if (country) {
      whereConditions.country = { contains: country, mode: "insensitive" };
    }

    return db.hosting.findMany({
      where: whereConditions,
      select: {
        id: true,
        title: true,
        address: true,
        city: true,
        country: true,
        postalCode: true,
        generalInfos: {
          select: {
            numberOfMaxPeople: true,
          },
        },
      },
      take: 10,
    });
  },

  async getRoomTypesByHostingId(hostingId: string) {
    return db.roomType.findMany({
      select: {
        id: true,
        name: true,
        numberOfRoomsAllocated: true,
        sections: {
          include: {
            regularBeds: true,
            extraBeds: true,
          },
        },
      },
      where: {
        hostingId,
      },
    });
  },
};
