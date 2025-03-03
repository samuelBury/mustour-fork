import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { validateSession } from "@/lib/lucia";

const prisma = new PrismaClient();

const searchClient = async (req: NextRequest) => {
  const { user } = await validateSession();

  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q");

  if (!query) {
    return NextResponse.json(
      { error: "Query parameter 'q' is required" },
      { status: 400 }
    );
  }

  const searchTerm = query.trim();

  const clients = await prisma.client.findMany({
    where: {
      OR: [
        { lastName: { contains: searchTerm, mode: "insensitive" } }, // Recherche dans le nom (prioritaire)
        { firstName: { contains: searchTerm, mode: "insensitive" } }, // Puis dans le prénom
        { email: { contains: searchTerm, mode: "insensitive" } }, // Ensuite dans l'email
        {
          OR: [
            { phone: { contains: searchTerm, mode: "insensitive" } },
            { homePhone: { contains: searchTerm, mode: "insensitive" } },
            { officePhone: { contains: searchTerm, mode: "insensitive" } },
          ],
        }, // Enfin, recherche dans tous les numéros de téléphone
      ],
      organizationId: user.organizationId,
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    take: 5,
  });

  return NextResponse.json(clients);
};

export const GET = withErrorHandling(searchClient);
