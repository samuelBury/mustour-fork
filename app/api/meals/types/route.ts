import { MealService } from "@/services/hosting/mealService";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
// Schéma pour la création d'un type de repas
const createMealTypeSchema = z.object({
  name: z.string().min(1, "Le nom du repas est requis"),
});

// GET - Récupérer tous les types de repas
export const GET = withErrorHandling(async () => {
  const mealService = new MealService();
  const mealTypes = await mealService.getAllMealTypes();
  return NextResponse.json(mealTypes);
});

// POST - Créer un nouveau type de repas
export const POST = withErrorHandling(async (request: NextRequest) => {
  const body = await request.json();
  const validation = createMealTypeSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      {
        message: "Données invalides",
        errors: validation.error.format(),
      },
      { status: 400 }
    );
  }

  const { name } = validation.data;
  const mealService = new MealService();
  const newMealType = await mealService.createMealType(name);

  return NextResponse.json(newMealType, { status: 201 });
});
