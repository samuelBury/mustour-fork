import { db } from "@/lib/database/db";

export const getHostings = async (
  organizationId?: string,
  searchQuery?: string
) => {
  const filter: any = {};

  if (organizationId) {
    filter.organizationId = organizationId;
  }

  if (searchQuery) {
    filter.OR = [
      { title: { contains: searchQuery, mode: "insensitive" } },
      { city: { contains: searchQuery, mode: "insensitive" } },
      { country: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  return db.hosting.findMany({
    where: filter,
    select: {
      id: true,
      title: true,
      address: true,
      city: true,
      country: true,
      photo: true,
      stars: true,
      hostingType: true,
    },
    orderBy: {
      title: "asc",
    },
  });
};

export const getHostingById = async (id: string) => {
  return db.hosting.findUnique({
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

export const getHostingAgeTypes = async (hostingId: string) => {
  return db.hostingAgeType.findMany({
    where: {
      hostingId,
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
