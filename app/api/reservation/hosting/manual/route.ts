import { NextRequest, NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import { manualRoomSearchService } from "@/services/reservation/manualRoomSearch.service";
import { logger } from "@/utils/logger";
import { manualRoomSearchCriteriaSchema } from "@/types/reservation/hotelSearch";
import { z } from "zod";

/**
 * POST /api/reservation/hosting/manual
 * Recherche manuelle de chambres - une chambre à la fois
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
      validatedCriteria = manualRoomSearchCriteriaSchema.parse(criteriaWithOrg);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        logger({
          message: "Validation error in manual room search criteria",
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

    logger({
      message: "Manual room search request received",
      context: {
        userId: user.id,
        organizationId: user.organizationId,
        room: validatedCriteria.room,
      },
    }).info();

    const results = await manualRoomSearchService.searchRoomManually(
      validatedCriteria
    );

    logger({
      message: "Manual room search completed",
      context: {
        resultsCount: results.length,
        userId: user.id,
      },
    }).info();

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la recherche manuelle de chambre",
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
