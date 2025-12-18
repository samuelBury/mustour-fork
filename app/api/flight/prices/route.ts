import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import flightSearchService from "@/services/reservation/flight";
import { logger } from "@/utils/logger";

export async function GET(req: NextRequest) {
  try {
    const { user } = await validateSession();

    if (!user) {
      return new NextResponse(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
      });
    }

    const searchParams = req.nextUrl.searchParams;
    const idsParam = searchParams.get("ids");

    if (!idsParam) {
      return NextResponse.json({});
    }

    const ids = idsParam.split(",").filter(Boolean);

    if (ids.length === 0) {
      return NextResponse.json({});
    }

    const prices = await flightSearchService.getPricesByIds(
      ids,
      user.organizationId
    );

    return NextResponse.json(prices);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des prix",
      context: error,
    }).error();
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la récupération des prix" }),
      { status: 500 }
    );
  }
}
