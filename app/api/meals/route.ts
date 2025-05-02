import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MealService } from "@/services/hosting/mealService";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

// Schéma de validation pour les données de repas
const mealItemSchema = z.object({
  included: z.boolean(),
  buyingPrice: z.number().optional().nullable(),
  sellingPrice: z.number().nullable().optional(),
});

// Schéma de validation pour les données de formulaire de repas
const mealFormDataSchema = z.record(
  z.string(), // ageTypeId
  z.record(
    z.string(), // mealTypeName
    mealItemSchema
  )
);

// Schéma pour la sauvegarde des repas
const saveMealDefaultsSchema = z.object({
  periodId: z.string(),
  formData: mealFormDataSchema,
  halfBoardVariant: z.string().optional(),
});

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
  Object.keys(formData).forEach((ageTypeId) => {
    Object.keys(formData[ageTypeId]).forEach((mealTypeName) => {
      if (formData[ageTypeId][mealTypeName].included === undefined) {
        formData[ageTypeId][mealTypeName].included = true;
      }
    });
  });

  const mealService = new MealService();

  //   // Utiliser la méthode processMealUpdates qui encapsule toute la logique
  //   // Utilisation de cast TS explicite pour correspondre au type attendu
  const result = await mealService.processMealUpdates(
    periodId,
    // Cette conversion est sûre car nous avons validé et complété les données manquantes
    formData as unknown as import("@/services/hosting/mealService").MealFormData,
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
