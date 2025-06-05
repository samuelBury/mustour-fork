import { NextResponse } from "next/server";
import {
  updatePersonnelJobType,
  deletePersonnelJobType,
} from "@/actions/personnelJobTypes";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { key } = await request.json();

    if (!key || !key.trim()) {
      return NextResponse.json(
        { error: "Le nom du métier ne peut pas être vide" },
        { status: 400 }
      );
    }

    const updatedJobType = await updatePersonnelJobType(id, key);
    return NextResponse.json(updatedJobType);
  } catch (error) {
    console.error("API Error updating personnel job type:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update personnel job type",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await deletePersonnelJobType(id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("API Error deleting personnel job type:", error);
    return NextResponse.json(
      { error: "Failed to delete personnel job type" },
      { status: 500 }
    );
  }
}
