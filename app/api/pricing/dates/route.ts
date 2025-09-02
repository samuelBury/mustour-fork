import { NextRequest, NextResponse } from "next/server";
import { PricingType } from "@prisma/client";
import { db } from "@/lib/database/db";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { logger } from "@/utils/logger";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const periodId = searchParams.get("periodId");
  const subPeriodId = searchParams.get("subPeriodId");
  const pricingType = searchParams.get("pricingType") as PricingType;

  if (!periodId || !pricingType) {
    return NextResponse.json(
      { error: "periodId and pricingType are required" },
      { status: 400 }
    );
  }

  try {
    // Récupérer les dates de prix pour la période/type donnés
    const pricingDates = await db.pricingDate.findMany({
      where: {
        periodId,
        ...(subPeriodId && { subPeriodId }),
        pricingType,
      },
      include: {
        roomAvailabilities: {
          select: {
            id: true,
            roomTypeId: true,
          },
        },
      },
      orderBy: {
        date: "asc",
      },
    });

    // Transformer les données pour le frontend
    const transformedDates = pricingDates.map((date) => ({
      id: date.id,
      date: date.date.toISOString(),
      type: pricingType.toLowerCase(),
      hasData: date.roomAvailabilities.length > 0,
      roomCount: date.roomAvailabilities.length,
    }));

    return NextResponse.json(transformedDates);
  } catch (error) {
    logger({
      message: "Error fetching pricing dates",
      context: {
        periodId,
        subPeriodId,
        pricingType,
        error,
      },
    }).error();

    return NextResponse.json(
      { error: "Failed to fetch pricing dates" },
      { status: 500 }
    );
  }
});
