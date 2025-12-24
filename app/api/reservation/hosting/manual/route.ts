import { NextRequest, NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import { searchHotels } from "@/services/reservation/hotelSearch.service";
import { logger } from "@/utils/logger";
import { simpleHotelSearchCriteriaSchema } from "@/types/reservation/hotelSearch";
import { z } from "zod";

/**
 * POST /api/reservation/hosting/manual
 * Recherche d'hôtels avec chambres et prix.
 * Retourne tous les hôtels disponibles, le filtrage par capacité se fait côté frontend.
 */
async function searchManualRoom(req: NextRequest) {
  try {
    const { user } = await validateSession();

    const body = await req.json();

    const criteriaWithOrg = {
      ...body,
      organizationId: user.organizationId,
    };

    let validatedCriteria;
    try {
      validatedCriteria =
        simpleHotelSearchCriteriaSchema.parse(criteriaWithOrg);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        logger({
          message: "Validation error in hotel search criteria",
          context: { errors: validationError.errors },
        }).error();

        return new NextResponse(
          JSON.stringify({
            success: false,
            error: "Donnees de recherche invalides",
            details: validationError.errors,
          }),
          { status: 400 }
        );
      }
      throw validationError;
    }

    const results = await searchHotels(validatedCriteria);

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche d'hôtels",
      context: error,
    }).error();

    return new NextResponse(
      JSON.stringify({
        success: false,
        error: "Erreur lors de la recherche",
        message: error instanceof Error ? error.message : "Erreur inconnue",
      }),
      { status: 500 }
    );
  }
}

export const POST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  searchManualRoom
);
