import { NextRequest, NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import flightSearchService from "@/services/reservation/flight";
import { logger } from "@/utils/logger";
import { flightSearchCriteriaSchema } from "@/types/reservation/flightSearch";
import { z } from "zod";

async function searchFlight(req: NextRequest) {
  try {
    const { user } = await validateSession();

    const body = await req.json();

    const criteriaWithOrg = {
      ...body,
      organizationId: user.organizationId,
    };

    let validatedCriteria;
    try {
      validatedCriteria = flightSearchCriteriaSchema.parse(criteriaWithOrg);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        logger({
          message: "Validation error in flight search criteria",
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
      message: "Flight search request received",
      context: {
        userId: user.id,
        organizationId: user.organizationId,
        criteria: validatedCriteria,
      },
    }).info();

    const results = await flightSearchService.searchAvailableFlights(
      validatedCriteria
    );

    const totalCount = results.outbound.length + (results.return?.length || 0);

    logger({
      message: "Flight search completed successfully",
      context: {
        outboundCount: results.outbound.length,
        returnCount: results.return?.length || 0,
        userId: user.id,
      },
    }).info();

    return NextResponse.json({
      success: true,
      data: results,
      count: totalCount,
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche de vols",
      context: error,
    }).error();

    return new NextResponse(
      JSON.stringify({
        error: "Erreur lors de la recherche de vols",
        message: error instanceof Error ? error.message : "Erreur inconnue",
      }),
      { status: 500 }
    );
  }
}

export const POST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  searchFlight
);
