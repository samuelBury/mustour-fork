import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await validateSession();

    const { id } = params;

    await db.settingValue_variousInfosHosting.delete({
      where: { id },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    logger({
      message: "Error deleting key",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to delete key" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await validateSession();

    const { id } = params;
    const { key } = await request.json();

    const updatedKey = await db.settingValue_variousInfosHosting.update({
      where: { id },
      data: { key },
    });

    return NextResponse.json(updatedKey);
  } catch (error) {
    logger({
      message: "Error updating key",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to update key" },
      { status: 500 }
    );
  }
}
