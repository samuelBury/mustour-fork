import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";

export async function GET(request: NextRequest) {
  try {
    const { user } = await validateSession();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("query") || "";

    if (!query || query.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const companies = await db.company.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { siret: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { city: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        reference: true,
        name: true,
        siret: true,
        email: true,
        city: true,
      },
      take: 10,
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ results: companies });
  } catch (error) {
    console.error("Error searching companies:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}