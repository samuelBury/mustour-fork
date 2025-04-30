import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { RoomPricingService } from "@/services/room-pricing/room-pricing.service";

// Instancier le service
const roomPricingService = new RoomPricingService();

// Endpoint pour récupérer les combinaisons compatibles avec un type de chambre
export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const roomTypeId = searchParams.get("roomTypeId");

  if (!roomTypeId) {
    return NextResponse.json(
      { message: "L'ID du type de chambre est requis" },
      { status: 400 }
    );
  }

  const combinations = await roomPricingService.getCompatibleCombinations(
    roomTypeId
  );
  return NextResponse.json(combinations);
});
