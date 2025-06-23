import { NextRequest, NextResponse } from "next/server";
import { RoomPricingService } from "@/services/room-pricing/room-pricing.service";
import { withHandlers } from "@/lib/handlers";

async function handleDELETE(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params;

  if (!roomId) {
    return NextResponse.json(
      { error: "ID de chambre manquant" },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { periodId, subPeriodId, pricingType = "SALE" } = body;

  const roomPricingService = new RoomPricingService();

  await roomPricingService.deleteRoomPricing(roomId, periodId, subPeriodId, pricingType);

  return NextResponse.json(
    { message: "Pricing de la chambre supprimé avec succès" },
    { status: 200 }
  );
}

export const DELETE = withHandlers(
  ["errorHandling", "checkAuth"],
  handleDELETE
);
