import { NextRequest, NextResponse } from "next/server";
import { allotmentService } from "@/services/allotment/allotment.service";
import { allotmentsArraySchema } from "@/types/hostingPricing";
import { withHandlers } from "@/lib/handlers";

async function POST(request: NextRequest) {
  const body = await request.json();
  const { hostingId, periodId, subPeriodId, allotments } = body;

  if (!hostingId) {
    return NextResponse.json(
      { error: "hostingId est requis" },
      { status: 400 }
    );
  }

  if (!allotments || !Array.isArray(allotments)) {
    return NextResponse.json(
      { error: "allotments doit être un tableau" },
      { status: 400 }
    );
  }

  const result = await allotmentService.saveAllotments(
    hostingId,
    periodId || null,
    subPeriodId || null,
    allotments
  );

  console.log("result", result);

  return NextResponse.json({
    success: true,
    data: allotments,
    message: "Allotements sauvegardés avec succès",
  });
}

async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const hostingId = searchParams.get("hostingId");
  const periodId = searchParams.get("periodId");
  const subPeriodId = searchParams.get("subPeriodId");

  if (!hostingId) {
    return NextResponse.json(
      { error: "hostingId est requis" },
      { status: 400 }
    );
  }

  const allotments = await allotmentService.getAllotmentsByPeriod(
    hostingId,
    periodId,
    subPeriodId
  );

  return NextResponse.json({
    success: true,
    data: allotments,
  });
}

const protectedPOST = withHandlers(["checkAuth", "errorHandling"], POST);
const protectedGET = withHandlers(["checkAuth", "errorHandling"], GET);

export { protectedPOST as POST, protectedGET as GET };
