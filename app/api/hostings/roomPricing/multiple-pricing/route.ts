// app/api/pricing/period-room-prices/route.ts
import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { RoomPricingService } from "@/services/room-pricing/room-pricing.service"; // Assurez-vous que le chemin est correct
import { logger } from "@/utils/logger";
import { SavePeriodBulkRoomPricesSchema } from "@/types/periodMultiRoomPricing";

const roomPriceService = new RoomPricingService(); // Instance du service modifié

export const POST = withErrorHandling(async (request: NextRequest) => {
  const body = await request.json();

  const validationResult = SavePeriodBulkRoomPricesSchema.safeParse(body);
  if (!validationResult.success) {
    return NextResponse.json(
      {
        message: "Validation des données échouée.",
        errors: validationResult.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const validatedData = validationResult.data;

  // L'appel au service reste le même
  const savedPrices = await roomPriceService.savePeriodBulkRoomPrices(
    validatedData
  );

  return NextResponse.json(
    {
      message: "Prix enregistrés avec succès.",
      data: savedPrices,
      count: savedPrices.length,
    },
    { status: 201 }
  );
});
