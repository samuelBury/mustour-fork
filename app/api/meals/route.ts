import { NextRequest, NextResponse } from "next/server";
import { MealService } from "@/services/hosting/mealService";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { saveMealDefaultsSchema } from "@/types/hostingRestoration";
// Schéma de validation pour les données de repas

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
  const mealDefaults = await mealService.getMealDefaultsByPeriodId(periodId);

  // Récupérer tous les types de repas pour trouver la variante demi-pension
  const mealTypes = await mealService.getAllMealTypes();
  const halfBoardType = mealTypes.find((type) => type.name === "demi-pension");
  const halfBoardVariant = halfBoardType
    ? (halfBoardType as any).halfBoardVariant
    : null;

  return NextResponse.json({
    success: true,
    data: {
      ...mealDefaults,
      halfBoardVariant,
    },
  });
});

// POST: Sauvegarder les repas
export const POST = withErrorHandling(async (req: NextRequest) => {
  const body = await req.json();
  // Valider les données entrantes
  let validatedData = null;
  try {
    validatedData = saveMealDefaultsSchema.parse(body);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Données invalides" },
      { status: 400 }
    );
  }
  // Assurer que les données correspondent bien au type MealFormData
  const { periodId, formData, halfBoardVariant } = validatedData;

  const mealService = new MealService();

  const result = await mealService.processMealUpdates(
    periodId,
    formData,
    halfBoardVariant
  );

  // Retourner une réponse simplifiée
  return NextResponse.json({
    success: true,
    data: {
      stats: result.stats,
      halfBoardVariant: result.halfBoardVariant,
    },
  });
});
