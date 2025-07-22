import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import { pricingPeriodSchema } from "@/types/hostingPricingPeriod";
import { pricingMutations } from "@/repository/pricing/mutations";
import { withHandlers } from "@/lib/handlers";

/**
 * Route pour récupérer une période tarifaire spécifique
 */
export const GET = withHandlers(
  ["checkAuth", "errorHandling"],
  async (
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const pricingPeriod = await pricingService.getPricingPeriodById(id);

    if (!pricingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(pricingPeriod);
  }
);

/**
 * Route pour mettre à jour une période tarifaire
 */
export const PUT = withHandlers(
  ["checkAuth", "errorHandling"],
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const data = await req.json();
    const url = new URL(req.url);
    const forceOverlap = url.searchParams.get("forceOverlap") === "true";

    // Vérifier que la période existe
    const existingPeriod = await pricingService.getPricingPeriodById(id);
    if (!existingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    // Validation du schema
    const validatedData = pricingPeriodSchema.parse(data);

    try {
      // Mise à jour avec gestion des chevauchements
      const updatedPeriod = await pricingService.updatePricingPeriod(
        id,
        validatedData,
        forceOverlap
      );
      return NextResponse.json(updatedPeriod);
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

/**
 * Route pour supprimer une période tarifaire
 */
export const DELETE = withHandlers(
  ["checkAuth", "errorHandling"],
  async (
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    // Vérifier que la période existe
    const existingPeriod = await pricingService.getPricingPeriodById(id);
    if (!existingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    await pricingMutations.deletePricingPeriod(id);

    return NextResponse.json({
      message: "Période tarifaire supprimée avec succès",
    });
  }
);
