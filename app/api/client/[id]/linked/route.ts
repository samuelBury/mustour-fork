import { NextRequest, NextResponse } from "next/server";
import { getLinkedClients } from "@/repository/client/queries";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";

const handler = async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  await validateSession();

  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { error: "Client ID is required" },
      { status: 400 }
    );
  }

  const linkedClients = await getLinkedClients(id);

  return NextResponse.json(linkedClients);
};

export const GET = withHandlers(["checkAuth", "errorHandling"], handler);
