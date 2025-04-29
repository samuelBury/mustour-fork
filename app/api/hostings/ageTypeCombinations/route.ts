import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { logger } from "@/utils/logger";
import { AgeTypeCombinationService } from "@/services/age-type-combinations/age-type-combination.service";

const ageTypeCombinationService = new AgeTypeCombinationService();

// Endpoint pour créer une nouvelle combinaison
export const POST = withErrorHandling(async (request: NextRequest) => {
  try {
    const data = await request.json();

    const {
      name = "Nouvelle combinaison",
      hostingId,
      selectedAgeTypes,
      selectedCounts,
      selectedRoomTypeIds,
    } = data;

    // Transformer les données pour le service
    const ageTypeSelections = selectedAgeTypes.map((ageTypeId: string) => ({
      ageTypeId,
      count: selectedCounts[ageTypeId] || 1,
    }));

    // Appel au service
    const combination = await ageTypeCombinationService.createCombination({
      name,
      hostingId,
      ageTypeSelections,
      roomTypeIds: selectedRoomTypeIds,
    });

    return NextResponse.json(combination);
  } catch (error) {
    logger({
      message: "Erreur lors de la création de la combinaison",
      context: error,
    }).error();

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Erreur lors de la création de la combinaison";

    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
});

// Endpoint pour récupérer les combinaisons d'un hébergement
export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const hostingId = searchParams.get("hostingId");
  const combinationId = searchParams.get("id");

  if (!hostingId && !combinationId) {
    return NextResponse.json(
      { message: "L'ID de l'hébergement ou de la combinaison est requis" },
      { status: 400 }
    );
  }

  try {
    // Si un ID de combinaison est fourni, on récupère cette combinaison spécifique
    if (combinationId) {
      const combination = await ageTypeCombinationService.getCombinationById(
        combinationId
      );
      return NextResponse.json(combination);
    }

    // Sinon, on récupère toutes les combinaisons de l'hébergement
    const combinations =
      await ageTypeCombinationService.getCombinationsByHostingId(hostingId!);
    return NextResponse.json(combinations);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des combinaisons",
      context: { error, hostingId, combinationId },
    }).error();

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Erreur lors de la récupération des combinaisons";

    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
});
