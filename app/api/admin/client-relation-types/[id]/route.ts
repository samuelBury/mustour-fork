import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { clientRelationTypeService } from "@/services/clientRelationTypeService";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await validateSession();

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const updateData = await request.json();
    const relationType = await clientRelationTypeService.update(id, updateData);

    return NextResponse.json(relationType);
  } catch (error) {
    console.error("Error updating client relation type:", error);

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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await validateSession();

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await clientRelationTypeService.delete(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting client relation type:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
