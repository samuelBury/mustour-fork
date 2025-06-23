import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RoomPricingService } from "@/services/room-pricing/room-pricing.service";
import { roomsPricingFormSchema } from "@/types/hostingPricing";
import { withHandlers } from "@/lib/handlers";

// Schéma de validation pour GET
const getRoomPricingSchema = z.object({
  hostingId: z.string().min(1, "hostingId est requis"),
  periodId: z.string().optional(),
  subPeriodId: z.string().optional(),
  pricingType: z
    .enum(["PURCHASE", "SALE", "ALLOTMENT"])
    .optional()
    .default("SALE"),
});

const roomPricingService = new RoomPricingService();

async function handleGET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // Validation des paramètres
  const params = getRoomPricingSchema.parse({
    hostingId: searchParams.get("hostingId"),
    periodId: searchParams.get("periodId") || undefined,
    subPeriodId: searchParams.get("subPeriodId") || undefined,
    pricingType: searchParams.get("pricingType") || undefined,
  });

  // Récupération des données
  const data = await roomPricingService.getRoomPricingData(
    params.hostingId,
    params.periodId,
    params.subPeriodId,
    params.pricingType
  );

  return NextResponse.json(data, { status: 200 });
}

async function handlePOST(request: NextRequest) {
  const body = await request.json();

  // Validation des données
  const validatedData = roomsPricingFormSchema.parse(body);
  // Sauvegarde des données (les données sont validées par Zod)
  await roomPricingService.saveRoomPricing(validatedData);

  return NextResponse.json(
    { message: "Pricing sauvegardé avec succès" },
    { status: 200 }
  );
}

export const GET = withHandlers(["errorHandling", "checkAuth"], handleGET);
export const POST = withHandlers(["errorHandling", "checkAuth"], handlePOST);
