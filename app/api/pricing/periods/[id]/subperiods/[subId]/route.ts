import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import { pricingSubPeriodSchema } from "@/types/hostingPricingPeriod";
import { logger } from "@/utils/logger";

/**
 * Route pour récupérer une sous-période tarifaire spécifique
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string }> }
) {
  try {
    const { subId } = await params;
    const subPeriod = await pricingService.getSubPeriodById(subId);

    if (!subPeriod) {
      return NextResponse.json(
        { message: "Sous-période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(subPeriod);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération d'une sous-période tarifaire",
      context: error,
    }).error();

    return NextResponse.json(
      {
        message:
          "Une erreur est survenue lors de la récupération de la sous-période",
      },
      { status: 500 }
    );
  }
}

/**
 * Route pour mettre à jour une sous-période tarifaire
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string }> }
) {
  try {
    const { id, subId } = await params;
    const data = await req.json();

    // Vérifier que la sous-période existe
    const existingSubPeriod = await pricingService.getSubPeriodById(subId);
    if (!existingSubPeriod) {
      return NextResponse.json(
        { message: "Sous-période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    // S'assurer que l'ID de la période parente reste le même
    data.pricingPeriodId = id;

    // Validation du schema
    const validatedData = pricingSubPeriodSchema.parse(data);

    try {
      // Mise à jour avec vérification des contraintes
      const updatedSubPeriod = await pricingService.updateSubPeriod(
        subId,
        validatedData
      );
      return NextResponse.json(updatedSubPeriod);
    } catch (error) {
      // Gestion des erreurs spécifiques
      if (error instanceof Error) {
        if (error.message.includes("chevauche")) {
          return NextResponse.json({ message: error.message }, { status: 409 });
        }
        if (error.message.includes("comprise")) {
          return NextResponse.json({ message: error.message }, { status: 400 });
        }
      }
      throw error;
    }
  } catch (error) {
    logger({
      message: "Erreur lors de la mise à jour d'une sous-période tarifaire",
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
          "Une erreur est survenue lors de la mise à jour de la sous-période",
      },
      { status: 500 }
    );
  }
}

/**
 * Route pour supprimer une sous-période tarifaire
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string }> }
) {
  try {
    const { subId } = await params;

    // Vérifier que la sous-période existe
    const existingSubPeriod = await pricingService.getSubPeriodById(subId);
    if (!existingSubPeriod) {
      return NextResponse.json(
        { message: "Sous-période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    await pricingService.deleteSubPeriod(subId);

    return NextResponse.json({
      message: "Sous-période tarifaire supprimée avec succès",
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression d'une sous-période tarifaire",
      context: error,
    }).error();

    return NextResponse.json(
      {
        message:
          "Une erreur est survenue lors de la suppression de la sous-période",
      },
      { status: 500 }
    );
  }
}
