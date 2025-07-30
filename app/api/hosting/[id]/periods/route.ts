import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { withHandlers } from "@/lib/handlers";

export const GET = withHandlers(
  ["errorHandling", "checkAuth"],
  async (_, { params }: { params: Promise<{ id: string }> }) => {
    const { id: hostingId } = await params;

    if (!hostingId) {
      return NextResponse.json(
        { error: "ID de l'hébergement requis" },
        { status: 400 }
      );
    }

    // Récupérer toutes les périodes de l'hébergement avec leurs sous-périodes
    const periods = await db.pricingPeriod.findMany({
      where: {
        hostingId: hostingId,
      },
      include: {
        subPeriods: {
          orderBy: {
            startDate: "asc",
          },
        },
      },
      orderBy: {
        startDate: "asc",
      },
    });

    return NextResponse.json(periods);
  }
);
