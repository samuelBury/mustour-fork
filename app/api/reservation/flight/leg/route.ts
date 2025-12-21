import { NextRequest, NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import flightSearchService from "@/services/reservation/flight";
import { logger } from "@/utils/logger";
import { z } from "zod";

const legSearchSchema = z.object({
  departureCity: z.string().optional(),
  arrivalCity: z.string().optional(),
  departureDate: z.string().optional(),
  seatClass: z.string().optional(),
  departureAirport: z.string().optional(),
  arrivalAirport: z.string().optional(),
  direction: z.enum(["aller", "retour"]),
});

async function searchFlightLeg(req: NextRequest) {
  const { user } = await validateSession();

  const body = await req.json();

  let validatedCriteria;
  try {
    validatedCriteria = legSearchSchema.parse(body);
  } catch (validationError) {
    if (validationError instanceof z.ZodError) {
      logger({
        message: "Validation error in leg search criteria",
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

  const results = await flightSearchService.searchFlightLeg({
    ...validatedCriteria,
    seatClass: validatedCriteria.seatClass || "economy",
    organizationId: user.organizationId,
  });

  return NextResponse.json({
    success: true,
    data: results,
    count: results.length,
  });
}

export const POST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  searchFlightLeg
);
