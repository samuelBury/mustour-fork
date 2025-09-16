import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import {
  pricingPeriodSchema,
  PricingPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { withHandlers } from "@/lib/handlers";

/**
 * Route pour récupérer toutes les périodes tarifaires
 */
export const GET = withHandlers(
  ["checkAuth", "errorHandling"],
  async (req: NextRequest) => {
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
    pricingPeriods = await pricingService.getPricingPeriodsByHostingId(
      hostingId
    );

    return NextResponse.json(pricingPeriods);
  }
);

/**
 * Route pour créer une nouvelle période tarifaire
 */
export const POST = withHandlers(
  ["checkAuth", "errorHandling"],
  async (req: NextRequest) => {
    const data = await req.json();
    const url = new URL(req.url);
    const forceOverlap = url.searchParams.get("forceOverlap") === "true";

    // Validation du schema de base (sans documents)
    const { documents, ...baseData } = data;
    const validatedData = pricingPeriodSchema.parse(baseData);

    try {
      // Création avec gestion des chevauchements et documents
      const newPeriod = await pricingService.createPricingPeriod(
        { ...validatedData, documents },
        forceOverlap
      );
      return NextResponse.json(newPeriod, { status: 201 });
    } catch (error) {
      // Gestion des erreurs spécifiques
      if (error instanceof Error) {
        // Vérifier si c'est une erreur JSON (chevauchement nécessitant confirmation)
        try {
          const errorData = JSON.parse(error.message);
          if (errorData.type === "OVERLAP_CONFIRMATION_NEEDED") {
            return NextResponse.json(
              { message: error.message },
              { status: 409 }
            );
          }
        } catch (parseError) {
          // Si ce n'est pas un JSON, traiter comme une erreur normale
        }

        // Erreur standard de chevauchement ou autre
        if (error.message.includes("chevauche")) {
          return NextResponse.json({ message: error.message }, { status: 409 });
        }
      }
      throw error;
    }
  }
);
