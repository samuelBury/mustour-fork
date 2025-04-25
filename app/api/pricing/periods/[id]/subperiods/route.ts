import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import { pricingSubPeriodSchema } from "@/types/hostingPricingPeriod";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { logger } from "@/utils/logger";

/**
 * Route pour récupérer toutes les sous-périodes d'une période tarifaire
 */
export const GET = withErrorHandling(
  async (
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    // Vérifier que la période existe
    const pricingPeriod = await pricingService.getPricingPeriodById(id);
    if (!pricingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    // Récupérer toutes les sous-périodes
    const subPeriods = await pricingService.getSubPeriodsByPeriodId(id);
    return NextResponse.json(subPeriods);
  }
);

/**
 * Route pour créer une nouvelle sous-période
 */
export const POST = withErrorHandling(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    try {
      // Vérifier que la période parente existe
      const pricingPeriod = await pricingService.getPricingPeriodById(id);
      if (!pricingPeriod) {
        return NextResponse.json(
          { message: "Période tarifaire non trouvée" },
          { status: 404 }
        );
      }

      // Récupérer et valider les données
      const data = await req.json();

      // S'assurer que l'ID de la période est bien défini
      data.pricingPeriodId = id;

      // Validation du schema
      const validatedData = pricingSubPeriodSchema.parse(data);

      try {
        // Création avec vérification des contraintes
        const newSubPeriod = await pricingService.createSubPeriod(
          validatedData
        );
        return NextResponse.json(newSubPeriod, { status: 201 });
      } catch (error) {
        // Gestion des erreurs spécifiques (chevauchement, hors période)
        if (error instanceof Error) {
          if (error.message.includes("chevauche")) {
            return NextResponse.json(
              { message: error.message },
              { status: 409 }
            );
          }
          if (error.message.includes("comprise")) {
            return NextResponse.json(
              { message: error.message },
              { status: 400 }
            );
          }
        }
        throw error;
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la création d'une sous-période tarifaire",
        context: error,
      }).error();

      if (error instanceof Error) {
        return NextResponse.json(
          { message: `Erreur de validation: ${error.message}` },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          message:
            "Une erreur est survenue lors de la création de la sous-période",
        },
        { status: 500 }
      );
    }
  }
);
