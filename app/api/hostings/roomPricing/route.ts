import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { RoomPricingService } from "@/services/room-pricing/room-pricing.service";
import { roomPricesSubmitSchema } from "@/types/roomPricing";
import { ZodError } from "zod";

// Instancier le service
const roomPricingService = new RoomPricingService();

// Endpoint pour récupérer les prix
export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const roomTypeId = searchParams.get("roomTypeId");
  const subPeriodId = searchParams.get("subPeriodId");

  if (!roomTypeId || !subPeriodId) {
    return NextResponse.json(
      {
        message: "Les ID du type de chambre et de la sous-période sont requis",
      },
      { status: 400 }
    );
  }

  const prices = await roomPricingService.getPrices(roomTypeId, subPeriodId);
  return NextResponse.json(prices);
});

// Endpoint pour enregistrer les prix
export const POST = withErrorHandling(async (request: NextRequest) => {
  const body = await request.json();

  // Valider les données avec Zod
  try {
    roomPricesSubmitSchema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: "Données invalides", errors: error.errors },
        { status: 400 }
      );
    }
    throw error;
  }

  const { prices } = body;

  if (!prices || !Array.isArray(prices) || prices.length === 0) {
    return NextResponse.json(
      { message: "Le corps de la requête doit contenir un tableau de prix" },
      { status: 400 }
    );
  }

  // Extraire les données communes à tous les prix
  const { roomTypeId, subPeriodId, ageTypeCombinationId } = prices[0];

  // Regrouper les prix par position et ageTypeId
  const formattedPrices = prices.map((price) => ({
    ageTypeId: price.ageTypeId,
    position: price.position,
    purchasePrice: price.purchasePrice,
    sellingPrice: price.sellingPrice,
  }));

  // Appeler le service pour enregistrer les prix
  const savedPrices = await roomPricingService.savePrices({
    roomTypeId,
    subPeriodId,
    ageTypeCombinationId,
    prices: formattedPrices,
  });

  return NextResponse.json(savedPrices);
});
