import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";

const handler = async (req: NextRequest): Promise<NextResponse> => {
  const { user } = await validateSession();
  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q") || "";
  const category = searchParams.get("category");

  // Si pas de query et pas de category, retourner vide
  if ((!query || query.length < 2) && !category) {
    return NextResponse.json([]);
  }

  // Construire le filtre WHERE
  const whereClause: Parameters<typeof db.supplier.findMany>[0]["where"] = {
    organizationId: user.organizationId,
  };

  // Filtre strict par catégorie si fourni
  if (category) {
    whereClause.category = category;
  }

  // Filtre de recherche textuelle si query fourni
  if (query && query.length >= 2) {
    whereClause.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { siret: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { city: { contains: query, mode: "insensitive" } },
    ];
  }

  const suppliers = await db.supplier.findMany({
    where: whereClause,
    select: {
      id: true,
      reference: true,
      name: true,
      siret: true,
      email: true,
      city: true,
      category: true,
    },
    take: 10,
    orderBy: {
      name: "asc",
    },
  });

  return NextResponse.json(suppliers);
};

export const GET = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  handler
);
