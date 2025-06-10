import { NextRequest, NextResponse } from "next/server";
import { MealService } from "@/services/hosting/mealService";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

// GET: Récupérer les repas pour une période
export const GET = withErrorHandling(async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const periodId = searchParams.get("periodId");

  if (!periodId) {
    return NextResponse.json(
      { success: false, error: "L'ID de la période est requis" },
      { status: 400 }
    );
  }

  const mealService = new MealService();
  const restorationData = await mealService.getRestorationLinesByPeriodId(
    periodId
  );

  return NextResponse.json({
    success: true,
    data: {
      restorationLines: restorationData || [],
    },
  });
});

// POST: Sauvegarder les repas avec nouvelle structure
export const POST = withErrorHandling(async (req: NextRequest) => {
  const body = await req.json();
  const { periodId, restorationLines } = body;

  if (!periodId || !Array.isArray(restorationLines)) {
    return NextResponse.json(
      {
        success: false,
        error: "Données invalides - periodId et restorationLines requis",
      },
      { status: 400 }
    );
  }

  const mealService = new MealService();

  await mealService.saveRestorationLines(periodId, undefined, restorationLines);

  return NextResponse.json({
    success: true,
    message: "Configuration de restauration sauvegardée",
  });
});
