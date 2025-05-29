import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { clientRelationTypeService } from "@/services/clientRelationTypeService";

export async function GET(request: NextRequest) {
  try {
    const { user } = await validateSession();

    if (!user || !user.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const relationTypes =
      await clientRelationTypeService.getActiveByOrganization(
        user.organizationId
      );

    const formattedTypes = relationTypes.map((type) => ({
      value: type.value,
      label: type.label,
    }));

    return NextResponse.json(formattedTypes);
  } catch (error) {
    console.error("Error fetching client relation types:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
