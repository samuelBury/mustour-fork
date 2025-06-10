import { MealService } from "@/services/hosting/mealService";
import { NextRequest } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { NextResponse } from "next/server";
import { saveMealDefaultsSchema } from "@/types/hostingRestoration";
import { logger } from "@/utils/logger";

export const GET = withErrorHandling(async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const subPeriodId = searchParams.get("subPeriodId");

  if (!subPeriodId) {
    return NextResponse.json(
      { success: false, error: "L'ID de la sous-période est requis" },
      { status: 400 }
    );
  }

  const mealService = new MealService();

  // Pour l'instant, retourner une structure vide pour les sous-périodes
  // TODO: implémenter la logique spécifique aux sous-périodes avec restorationLines

  return NextResponse.json({
    success: true,
    data: {
      restorationLines: [],
    },
  });
});

// POST: Sauvegarder les repas avec nouvelle structure
export const POST = withErrorHandling(async (req: NextRequest) => {
  const body = await req.json();

  const { subPeriodId, periodId, restorationLines } = body;

  if (!subPeriodId || !periodId || !Array.isArray(restorationLines)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Données invalides - subPeriodId, periodId et restorationLines requis",
      },
      { status: 400 }
    );
  }

  const mealService = new MealService();

  try {
    // TODO: implémenter la sauvegarde spécifique aux sous-périodes
    // Pour l'instant, utiliser la même logique que les périodes
    const result = await mealService.saveRestorationLines(
      periodId,
      restorationLines
    );

    return NextResponse.json({
      success: true,
      message: "Configuration de restauration sauvegardée pour la sous-période",
      data: result,
    });
  } catch (error) {
    console.error(
      "Erreur lors de la sauvegarde des lignes de restauration pour sous-période:",
      error
    );
    return NextResponse.json(
      { success: false, error: "Erreur lors de la sauvegarde" },
      { status: 500 }
    );
  }
});
