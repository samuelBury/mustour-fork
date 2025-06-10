import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET: Récupérer les types de restauration pour une période
export const GET = withErrorHandling(async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const periodId = searchParams.get("periodId");

  if (!periodId) {
    return NextResponse.json(
      { success: false, error: "L'ID de la période est requis" },
      { status: 400 }
    );
  }

  try {
    const restorationLines = await prisma.restorationLine.findMany({
      where: {
        pricingPeriodId: periodId,
        pricingSubPeriodId: null, // Seulement les lignes de la période principale
      },
      include: {
        meals: {
          include: {
            ageType: true,
            mealType: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Transformer les données pour correspondre au format attendu par le frontend
    const transformedLines = restorationLines.map((line) => {
      // Grouper par nom de repas
      const mealsByType = line.meals.reduce((acc, meal) => {
        const mealName = meal.mealType.name;
        if (!acc[mealName]) {
          acc[mealName] = {};
        }
        acc[mealName][meal.ageTypeId] = {
          included: true,
          buyingPrice: meal.buyingPrice,
          sellingPrice: meal.sellingPrice,
        };
        return acc;
      }, {} as Record<string, Record<string, any>>);

      return {
        id: line.id,
        type: line.type,
        label: line.label,
        meals: mealsByType,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        restorationLines: transformedLines,
      },
    });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des types de restauration:",
      error
    );
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération" },
      { status: 500 }
    );
  }
});

// POST: Sauvegarder les types de restauration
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

  console.log("restorationLines", restorationLines);

  try {
    // Supprimer les anciennes lignes de restauration pour cette période
    const del = await prisma.restorationLine.deleteMany({
      where: {
        pricingPeriodId: periodId,
        pricingSubPeriodId: null,
      },
    });
    console.log("del", del);
    // Créer les nouvelles lignes
    for (const line of restorationLines) {
      const restorationLine = await prisma.restorationLine.create({
        data: {
          type: line.type,
          label: line.label,
          pricingPeriodId: periodId,
        },
      });

      // Créer les repas pour cette ligne
      const mealsToCreate = [];

      for (const [mealName, ageTypeData] of Object.entries(line.meals)) {
        // Trouver ou créer le type de repas
        let mealType = await prisma.mealType.findUnique({
          where: { name: mealName },
        });

        if (!mealType) {
          mealType = await prisma.mealType.create({
            data: { name: mealName },
          });
        }

        // Créer les données pour chaque type d'âge
        for (const [ageTypeId, mealData] of Object.entries(
          ageTypeData as Record<string, any>
        )) {
          mealsToCreate.push({
            restorationLineId: restorationLine.id,
            ageTypeId: ageTypeId,
            mealTypeId: mealType.id,
            buyingPrice: mealData.buyingPrice || 0,
            sellingPrice: mealData.sellingPrice || 0,
          });
        }
      }

      if (mealsToCreate.length > 0) {
        await prisma.restorationMeal.createMany({
          data: mealsToCreate,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Configuration de restauration sauvegardée",
    });
  } catch (error) {
    console.error("Erreur lors de la sauvegarde:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la sauvegarde" },
      { status: 500 }
    );
  }
});
