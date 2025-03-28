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

    // Récupérer le nombre total de clients
    const totalClients = await db.client.count({
      where: { organizationId: user.organizationId },
    });

    // Récupérer les clients pour la page courante
    const clients = await db.client.findMany({
      where: {
        organizationId: user.organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        country: true,
        reference: true,
      },
      skip,
      take: size,
    });

    return NextResponse.json({
      clients,
      total: totalClients,
      page,
      size,
      totalPages: Math.ceil(totalClients / size),
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des clients:", error);
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la récupération des clients" }),
      { status: 500 }
    );
  }
}
