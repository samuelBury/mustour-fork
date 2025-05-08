import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { HostingPricingDetailsService } from "@/services/hosting/hosting-pricing-details.service";

const hostingPricingDetailsService = new HostingPricingDetailsService();

export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const periodId = searchParams.get("periodId");
  const hostingId = searchParams.get("hostingId");

  if (!hostingId) {
    // Cette vérification est un peu redondante car Next.js ne routerait pas ici sans hostingId
    return NextResponse.json(
      { message: "hostingId is required in path" },
      { status: 400 }
    );
  }

  if (!periodId) {
    return NextResponse.json(
      { message: "periodId query parameter is required" },
      { status: 400 }
    );
  }

  // Le service gère déjà la vérification de l'utilisateur/organisation
  const pricingDetails =
    await hostingPricingDetailsService.getPricingDetailsForPeriod(
      hostingId,
      periodId
    );
  return NextResponse.json(pricingDetails);
});
