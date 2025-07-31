import { db } from "@/lib/database/db";

export const searchClients = async (organizationId: string, search: string) => {
  if (!search || search.length < 2) return [];

  return db.client.findMany({
    where: {
      organizationId,
      OR: [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { reference: { contains: search, mode: "insensitive" } }
      ]
    },
    take: 10,
    orderBy: [
      { lastName: "asc" },
      { firstName: "asc" }
    ]
  });
};