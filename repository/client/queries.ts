import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";

export const searchClients = async (
  organizationId: string,
  search: string,
  field?: "firstName" | "lastName" | "email" | "phone" | "all"
) => {
  if (!search || search.length < 2) return [];

  let whereCondition: Prisma.ClientWhereInput = { organizationId };

  const searchValue = search && search.trim().toLowerCase();

  if (field && field !== "all") {
    whereCondition[field] = { contains: searchValue, mode: "insensitive" };
  } else {
    whereCondition.OR = [
      { firstName: { contains: searchValue, mode: "insensitive" } },
      { lastName: { contains: searchValue, mode: "insensitive" } },
      { email: { contains: searchValue, mode: "insensitive" } },
      { phone: { contains: searchValue, mode: "insensitive" } },
      { reference: { contains: searchValue, mode: "insensitive" } },
    ];
  }

  return db.client.findMany({
    where: whereCondition,
    take: 10,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
};
