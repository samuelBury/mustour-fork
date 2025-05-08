import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { logger } from "@/utils/logger";
import { AgeTypeCombinationService } from "@/services/age-type-combinations/age-type-combination.service";

const ageTypeCombinationService = new AgeTypeCombinationService();

// Endpoint pour créer une nouvelle combinaison
export const POST = withErrorHandling(async (request: NextRequest) => {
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
});

// Endpoint pour mettre à jour une combinaison existante
export const PUT = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const combinationId = searchParams.get("id");

  if (!combinationId) {
    return NextResponse.json(
      { message: "L'ID de la combinaison est requis" },
      { status: 400 }
    );
  }

  const data = await request.json();
  const {
    name,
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
  const combination = await ageTypeCombinationService.updateCombination(
    combinationId,
    {
      name,
      hostingId,
      ageTypeSelections,
      roomTypeIds: selectedRoomTypeIds,
    }
  );

  return NextResponse.json(combination);
});

// Endpoint pour récupérer les combinaisons d'un hébergement
export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const hostingId = searchParams.get("hostingId");
  const combinationId = searchParams.get("id");
  const periodId = searchParams.get("periodId");
  const roomTypeIdsParam = searchParams.get("roomTypeIds");

  const roomTypeIds =
    roomTypeIdsParam && roomTypeIdsParam.length > 0
      ? roomTypeIdsParam.split(",")
      : [];

  if (!hostingId && !combinationId) {
    return NextResponse.json(
      { message: "L'ID de l'hébergement ou de la combinaison est requis" },
      { status: 400 }
    );
  }

  try {
    if (combinationId) {
      const combination = await ageTypeCombinationService.getCombinationById(
        combinationId,
        periodId ?? undefined,
        roomTypeIds
      );
      return NextResponse.json(combination);
    }

    if (hostingId) {
      const combinations =
        await ageTypeCombinationService.getCombinationsByHostingId(
          hostingId,
          periodId ?? undefined,
          roomTypeIds
        );
      return NextResponse.json(combinations);
    }
    // Ce cas ne devrait pas être atteint à cause de la vérification initiale,
    // mais on le garde pour la complétude.
    return NextResponse.json(
      { message: "Paramètres de requête invalides" },
      { status: 400 }
    );
  } catch (error) {
    logger({
      message: "Erreur API lors de la récupération des combinaisons",
      context: { error, hostingId, combinationId, periodId, roomTypeIds },
    }).error();

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Erreur lors de la récupération des combinaisons";

    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
});

// Endpoint pour supprimer une combinaison
export const DELETE = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const combinationId = searchParams.get("id");

  if (!combinationId) {
    return NextResponse.json(
      { message: "L'ID de la combinaison est requis" },
      { status: 400 }
    );
  }
  await ageTypeCombinationService.deleteCombination(combinationId);
  return NextResponse.json({ success: true });
});
