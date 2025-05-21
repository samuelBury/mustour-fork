import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import hostingService from "@/services/hosting/hosting.service";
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
    const title = searchParams.get("title");
    const address = searchParams.get("address");
    const city = searchParams.get("city");
    const country = searchParams.get("country");
    const excludeIds = searchParams.get("excludeIds");

    const isFieldsFilled = checkFields({
      query,
      title,
      address,
      city,
      country,
    });

    if (!isFieldsFilled) {
      return NextResponse.json([]);
    }

    const hostings = await hostingService.search({
      query,
      organizationId: user.organizationId,
      title,
      address,
      city,
      country,
      excludeIds: excludeIds ? excludeIds.split(",") : undefined,
    });

    return NextResponse.json(hostings);
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche d'hébergements",
      context: error,
    }).error();
    return new NextResponse(
      JSON.stringify({ error: "Erreur lors de la recherche d'hébergements" }),
      { status: 500 }
    );
  }
}
