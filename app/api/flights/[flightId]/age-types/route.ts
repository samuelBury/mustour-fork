import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { withHandlers } from "@/lib/handlers";

const baseHandler = async (
  request: NextRequest,
  { params }: { params: Promise<{ flightId: string }> }
) => {
  const user = await getCurrentUser();
  const { flightId } = await params;

  if (!user?.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const flightAgeTypes = await db.flightAgeType.findMany({
    where: {
      flightId: flightId,
      isActive: true,
      flight: {
        organizationId: user.organizationId,
      },
    },
    include: {
      ageType: true,
    },
    orderBy: {
      order: "asc",
    },
  });

  return NextResponse.json(flightAgeTypes);
};

export const GET = withHandlers(["checkAuth", "errorHandling"], baseHandler);
