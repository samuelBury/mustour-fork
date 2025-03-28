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
    const page = parseInt(searchParams.get("page") || "1");
    const size = parseInt(searchParams.get("size") || "10");
    const skip = (page - 1) * size;

    // Récupérer le nombre total d'hébergements
    const totalHostings = await db.hosting.count({
      where: { organizationId: user.organizationId },
    });

    // Récupérer les hébergements pour la page courante
    const hostings = await db.hosting.findMany({
      where: {
        organizationId: user.organizationId,
      },
      orderBy: {
        createdAt: "desc",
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
      skip,
      take: size,
    });

    // Formater les résultats
    const formattedHostings = hostings.map((hosting) => ({
      id: hosting.id,
      title: hosting.title,
      city: hosting.city,
      country: hosting.country,
      address: hosting.address,
      hostingType: hosting.hostingType,
      stars: hosting.stars,
      roomCount: hosting._count.roomTypes,
    }));

    return NextResponse.json({
      hostings: formattedHostings,
      total: totalHostings,
      page,
      size,
      totalPages: Math.ceil(totalHostings / size),
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des hébergements:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Erreur lors de la récupération des hébergements",
      }),
      { status: 500 }
    );
  }
}
