import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";

export async function GET(req: NextRequest) {
  try {
    const { user } = await validateSession();

    if (!user) {
      return new NextResponse(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
      });
    }

    const searchParams = req.nextUrl.searchParams;
    const query = searchParams.get("q");

    if (!query || query.length < 2) {
      return NextResponse.json([]);
    }

    const clients = await db.client.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query, mode: "insensitive" } },
          { reference: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        reference: true,
      },
      take: 10,
    });

    return NextResponse.json(clients);
  } catch (error) {
    console.error("Erreur lors de la recherche de clients:", error);
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche de clients" }),
      { status: 500 }
    );
  }
}
