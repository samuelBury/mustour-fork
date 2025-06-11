import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { getHostingAgeTypes } from "@/repository/hosting-age-types/queries";
import { logger } from "@/utils/logger";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const hostingId = searchParams.get("hostingId");

  if (!hostingId) {
    return NextResponse.json(
      { message: "L'ID de l'hébergement est requis" },
      { status: 400 }
    );
  }

  try {
    const ageTypes = await getHostingAgeTypes(hostingId);

    // Transformer les données pour renvoyer uniquement les informations nécessaires
    const formattedAgeTypes = ageTypes.map((item) => ({
      id: item.ageType.id,
      label: item.ageType.label,
      minAge: item.ageType.minAge,
      maxAge: item.ageType.maxAge,
      isActive: item.ageType.isActive,
      iconClass: item.ageType.iconClass,
      baseType: item.ageType.baseType,
      outsideParentRoom: item.ageType.outsideParentRoom || false,
    }));

    return NextResponse.json(formattedAgeTypes);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des types d'âge",
      context: { error, hostingId },
    }).error();
    return NextResponse.json(
      { message: "Erreur lors de la récupération des types d'âge" },
      { status: 500 }
    );
  }
});
