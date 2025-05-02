import { MealService } from "@/services/hosting/mealService";
import { NextRequest } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { NextResponse } from "next/server";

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
  const mealDefaults = await mealService.getMergedMealPrices(subPeriodId);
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
