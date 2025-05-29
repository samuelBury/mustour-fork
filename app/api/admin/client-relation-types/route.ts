import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { clientRelationTypeService } from "@/services/clientRelationTypeService";

export async function POST(request: NextRequest) {
  try {
    const { user } = await validateSession();

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { label, value, organizationId } = await request.json();

    if (!label || !value) {
      return NextResponse.json(
        { error: "Label and value are required" },
        { status: 400 }
      );
    }

    if (user.organizationId !== organizationId) {
      return NextResponse.json(
        { error: "Organization mismatch" },
        { status: 403 }
      );
    }

    const relationType = await clientRelationTypeService.create(
      { label, value },
      organizationId
    );

    return NextResponse.json(relationType);
  } catch (error) {
    console.error("Error creating client relation type:", error);

    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return NextResponse.json(
        { error: "Cette valeur existe déjà" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
