import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";

const handler = async (req: NextRequest): Promise<NextResponse> => {
  const { user } = await validateSession();
  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q") || "";

  if (!query || query.length < 2) {
    return NextResponse.json([]);
  }

  const suppliers = await db.supplier.findMany({
    where: {
      organizationId: user.organizationId,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { siret: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { category: { contains: query, mode: "insensitive" } },
      ],
    },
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
