import { NextRequest, NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import hotelSearchService from "@/services/reservation/hosting";
import { logger } from "@/utils/logger";
import { hotelSearchCriteriaSchema } from "@/types/reservation/hotelSearch";
import { z } from "zod";

/**
 * POST /api/reservation/hotels/search
 * Recherche les hôtels disponibles avec matching des chambres selon les critères
 */
async function searchHosting(req: NextRequest) {
  try {
    const { user } = await validateSession();

    // Parser le body de la requête
    const body = await req.json();

    // Ajouter l'organizationId de l'utilisateur connecté
    const criteriaWithOrg = {
      ...body,
      organizationId: user.organizationId,
    };

    // Valider les critères avec Zod
    let validatedCriteria;
    try {
      validatedCriteria = hotelSearchCriteriaSchema.parse(criteriaWithOrg);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        logger({
          message: "Validation error in hotel search criteria",
          context: { errors: validationError.errors },
        }).error();

        return new NextResponse(
          JSON.stringify({
            error: "Données de recherche invalides",
            details: validationError.errors,
          }),
          { status: 400 }
        );
      }
      throw validationError;
    }

    logger({
      message: "Hotel search request received",
      context: {
        userId: user.id,
        organizationId: user.organizationId,
        criteria: validatedCriteria,
      },
    }).info();

    // Effectuer la recherche avec matching
    const results = await hotelSearchService.searchAvailableHotels(
      validatedCriteria
    );

    logger({
      message: "Hotel search completed successfully",
      context: {
        resultsCount: results.length,
        userId: user.id,
      },
    }).info();

    return NextResponse.json({
      success: true,
      data: results,
      count: results.length,
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche d'hôtels avec matching",
      context: error,
    }).error();

    return new NextResponse(
      JSON.stringify({
        error: "Erreur lors de la recherche d'hôtels",
        message: error instanceof Error ? error.message : "Erreur inconnue",
      }),
      { status: 500 }
    );
  }
}

export const POST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  searchHosting
);
