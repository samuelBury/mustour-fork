import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import flightService from "@/services/flight/flight.service";
import { logger } from "@/utils/logger";
import { checkFields } from "@/utils/checker";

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
    const departureCountry = searchParams.get("departureCountry");
    const departureCity = searchParams.get("departureCity");
    const departureAirport = searchParams.get("departureAirport");
    const arrivalCity = searchParams.get("arrivalCity");
    const departureDate = searchParams.get("departureDate");
    const arrivalDate = searchParams.get("arrivalDate");
    const departureTime = searchParams.get("departureTime");
    const excludeIds = searchParams.get("excludeIds");

    const isFieldsFilled = checkFields({
      query,
      departureCountry,
      departureCity,
      departureAirport,
      arrivalCity,
      departureDate,
      arrivalDate,
      departureTime,
    });

    if (!isFieldsFilled) {
      return NextResponse.json([]);
    }

    const flights = await flightService.search({
      query,
      organizationId: user.organizationId,
      departureCity,
      departureAirport,
      arrivalCity,
      departureDate,
      arrivalDate,
      departureTime,
      departureCountry,
      excludeIds: excludeIds ? excludeIds.split(",") : undefined,
    });

    return NextResponse.json(flights);
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche de vols",
      context: error,
    }).error();
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche de vols" }),
      { status: 500 }
    );
  }
}
