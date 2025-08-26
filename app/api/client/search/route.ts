import { NextRequest, NextResponse } from "next/server";
import { searchClients } from "@/repository/client/queries";
import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";

const handler = async (req: NextRequest) => {
  const { user } = await validateSession();

  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q");
  const field = searchParams.get("field") as
    | "firstName"
    | "lastName"
    | "email"
    | "phone"
    | "all"
    | null;

  if (!query || query.length < 2) {
    return NextResponse.json([]);
  }

  const clients = await searchClients(
    user.organizationId,
    query,
    field || "all"
  );

  return NextResponse.json(clients);
};

export const GET = withHandlers(["checkAuth", "errorHandling"], handler);
