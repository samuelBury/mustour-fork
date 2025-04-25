import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import { pricingPeriodSchema } from "@/types/hostingPricingPeriod";
import { pricingMutations } from "@/repository/pricing/mutations";
import { logger } from "@/utils/logger";

/**
 * Route pour récupérer une période tarifaire spécifique
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const pricingPeriod = await pricingService.getPricingPeriodById(id);

    if (!pricingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(pricingPeriod);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération d'une période tarifaire",
      context: error,
    }).error();

    return NextResponse.json(
      {
        message:
          "Une erreur est survenue lors de la récupération de la période",
      },
      { status: 500 }
    );
  }
}

/**
 * Route pour mettre à jour une période tarifaire
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await req.json();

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
      // Mise à jour et vérification des chevauchements
      const updatedPeriod = await pricingService.updatePricingPeriod(
        id,
        validatedData
      );
      return NextResponse.json(updatedPeriod);
    } catch (error) {
      // Gestion des erreurs spécifiques - chevauchement
      if (error instanceof Error && error.message.includes("chevauche")) {
        return NextResponse.json({ message: error.message }, { status: 409 });
      }
      throw error;
    }
  } catch (error) {
    logger({
      message: "Erreur lors de la mise à jour d'une période tarifaire",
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
        message: "Une erreur est survenue lors de la mise à jour de la période",
      },
      { status: 500 }
    );
  }
}

/**
 * Route pour supprimer une période tarifaire
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression d'une période tarifaire",
      context: error,
    }).error();

    return NextResponse.json(
      {
        message: "Une erreur est survenue lors de la suppression de la période",
      },
      { status: 500 }
    );
  }
}
