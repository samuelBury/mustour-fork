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
    const departureCity = searchParams.get("departureCity");
    const arrivalCity = searchParams.get("arrivalCity");
    const departureDate = searchParams.get("departureDate");
    const arrivalDate = searchParams.get("arrivalDate");
    const company = searchParams.get("company");
    const autocarNumber = searchParams.get("autocarNumber");
    const departureCountry = searchParams.get("departureCountry");
    const transportNumber = searchParams.get("transportNumber");
    const departureTerminal = searchParams.get("departureTerminal");
    const departureGateTime = searchParams.get("departureGateTime");
    const excludeIds = searchParams.get("excludeIds");

    const isFieldsFilled = checkFields({
      query,
      departureCity,
      arrivalCity,
      departureDate,
      arrivalDate,
      company,
      autocarNumber,
      departureCountry,
      transportNumber,
      departureTerminal,
      departureGateTime,
    });

    if (!isFieldsFilled) {
      return NextResponse.json([]);
    }

    // Rechercher dans la table Flight avec transportMode = "AUTOCAR"
    const autocars = await flightService.search({
      query,
      organizationId: user.organizationId,
      departureCity,
      arrivalCity,
      departureDate,
      arrivalDate,
      departureTime: departureGateTime, // Utiliser le champ correspondant
      departureCountry,
      transportMode: "AUTOCAR", // Filtrer uniquement les autocars
      excludeIds: excludeIds ? excludeIds.split(",") : undefined,
    });

    return NextResponse.json(autocars);
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche d'autocars",
      context: error,
    }).error();
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche d'autocars" }),
      { status: 500 }
    );
  }
}
