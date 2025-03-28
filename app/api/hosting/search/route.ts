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

    const hostings = await db.hosting.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { city: { contains: query, mode: "insensitive" } },
          { country: { contains: query, mode: "insensitive" } },
          { region: { contains: query, mode: "insensitive" } },
          { address: { contains: query, mode: "insensitive" } },
          { hostingType: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        title: true,
        city: true,
        country: true,
        address: true,
        hostingType: true,
        stars: true,
        _count: {
          select: {
            roomTypes: true,
          },
        },
      },
      take: 10,
    });

    // Formate les résultats pour inclure les informations de comptage
    const formattedResults = hostings.map((hosting) => ({
      id: hosting.id,
      title: hosting.title,
      city: hosting.city,
      country: hosting.country,
      address: hosting.address,
      hostingType: hosting.hostingType,
      stars: hosting.stars,
      roomCount: hosting._count.roomTypes,
    }));

    return NextResponse.json(formattedResults);
  } catch (error) {
    console.error("Erreur lors de la recherche d'hébergements:", error);
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche d'hébergements" }),
      { status: 500 }
    );
  }
}
