import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import {
  pricingPeriodSchema,
  PricingPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { logger } from "@/utils/logger";

/**
 * Route pour récupérer toutes les périodes tarifaires
 */
export const GET = withErrorHandling(async (req: NextRequest) => {
  // Récupérer le paramètre hostingId de la requête
  const url = new URL(req.url);
  const hostingId = url.searchParams.get("hostingId");

  if (!hostingId) {
    return NextResponse.json(
      { message: "L'ID de l'hébergement est requis" },
      { status: 400 }
    );
  }

  let pricingPeriods: PricingPeriodFormData[] = [];

  // Si hostingId est fourni, filtrer les périodes par hébergement
  pricingPeriods = await pricingService.getPricingPeriodsByHostingId(hostingId);

  return NextResponse.json(pricingPeriods);
});

/**
 * Route pour créer une nouvelle période tarifaire
 */
export const POST = withErrorHandling(async (req: NextRequest) => {
  try {
    const data = await req.json();

    // Validation du schema
    const validatedData = pricingPeriodSchema.parse(data);

    try {
      // Vérification des chevauchements
      const newPeriod = await pricingService.createPricingPeriod(validatedData);
      return NextResponse.json(newPeriod, { status: 201 });
    } catch (error) {
      // Gestion des erreurs spécifiques - chevauchement
      if (error instanceof Error && error.message.includes("chevauche")) {
        return NextResponse.json({ message: error.message }, { status: 409 });
      }
      throw error;
    }
  } catch (error) {
    logger({
      message: "Erreur lors de la création d'une période tarifaire",
      context: error,
    }).error();

    if (error instanceof Error) {
      return NextResponse.json(
        { message: `Erreur de validation: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Une erreur est survenue lors de la création de la période" },
      { status: 500 }
    );
  }
});
