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

    const autocars = await db.autocar.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [
          { departureCity: { contains: query, mode: "insensitive" } },
          { arrivalCity: { contains: query, mode: "insensitive" } },
          { company: { contains: query, mode: "insensitive" } },
          { autocarNumber: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        departureCity: true,
        arrivalCity: true,
        company: true,
        autocarNumber: true,
        departureStation: true,
        arrivalStation: true,
        departureDate: true,
        arrivalDate: true,
        reference: true,
      },
      take: 10,
    });

    return NextResponse.json(autocars);
  } catch (error) {
    console.error("Erreur lors de la recherche d'autocars:", error);
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche d'autocars" }),
      { status: 500 }
    );
  }
}
