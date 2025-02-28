import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

const deleteRoute = async (
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  await validateSession();

  const { id } = await params;

  await db.settingValue_variousInfosHosting.delete({
    where: { id },
  });

  return new NextResponse(null, { status: 204 });
};

const putRoute = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  await validateSession();

  const { id } = await params;
  const { key } = await request.json();

  const updatedKey = await db.settingValue_variousInfosHosting.update({
    where: { id },
    data: { key },
  });

  return NextResponse.json(updatedKey);
};

export const DELETE = withErrorHandling(deleteRoute);
export const PUT = withErrorHandling(putRoute);
