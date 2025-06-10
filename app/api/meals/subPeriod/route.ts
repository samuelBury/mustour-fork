import { NextRequest, NextResponse } from "next/server";
import { MealService } from "@/services/hosting/mealService";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

// GET: Récupérer les types de restauration pour une sous-période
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
  const restorationData = await mealService.getRestorationLinesBySubPeriodId(
    subPeriodId
  );

  return NextResponse.json({
    success: true,
    data: {
      restorationLines: restorationData || [],
    },
  });
});

// POST: Sauvegarder les types de restauration pour une sous-période
export const POST = withErrorHandling(async (req: NextRequest) => {
  const body = await req.json();
  const { subPeriodId, restorationLines } = body;

  if (!subPeriodId || !Array.isArray(restorationLines)) {
    return NextResponse.json(
      {
        success: false,
        error: "Données invalides - subPeriodId et restorationLines requis",
      },
      { status: 400 }
    );
  }

  const mealService = new MealService();

  await mealService.saveRestorationLines(
    undefined,
    subPeriodId,
    restorationLines
  );

  return NextResponse.json({
    success: true,
    message: "Configuration de restauration sauvegardée pour la sous-période",
  });
});
