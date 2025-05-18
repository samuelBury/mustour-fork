import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import flightService from "@/services/flight/flight.service";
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
    const query = searchParams.get("q");
    const departureCountry = searchParams.get("departureCountry");
    const departureCity = searchParams.get("departureCity");
    const arrivalCity = searchParams.get("arrivalCity");
    const departureDate = searchParams.get("departureDate");
    const arrivalDate = searchParams.get("arrivalDate");
    const departureTime = searchParams.get("departureTime");

    const isFieldsFilled = checkFields({
      query,
      departureCountry,
      departureCity,
      arrivalCity,
      departureDate,
      arrivalDate,
      departureTime,
    });

    if (!isFieldsFilled) {
      return NextResponse.json([]);
    }

    console.log(departureDate, arrivalDate);

    const flights = await flightService.search({
      query,
      organizationId: user.organizationId,
      departureCity,
      arrivalCity,
      departureDate,
      arrivalDate,
      departureTime,
      departureCountry,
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

const checkFields = (urlParams: {
  query: string;
  departureCountry: string;
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
  arrivalDate: string;
  departureTime: string;
}) => {
  // Vérifie si au moins un des champs est rempli
  if (
    urlParams.query ||
    urlParams.departureCountry ||
    urlParams.departureCity ||
    urlParams.arrivalCity ||
    urlParams.departureDate ||
    urlParams.arrivalDate ||
    urlParams.departureTime
  ) {
    return true; // Retourne true si au moins un champ est rempli
  }
  return false; // Retourne false si tous les champs sont vides
};
