import { NextRequest, NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { TripService } from "@/services/trip/trip.service";

export const GET = withErrorHandling(async (req: NextRequest) => {
  const tripService = new TripService();
  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q") || "";

  if (!query) {
    return NextResponse.json([]);
  }

  const searchResults = await tripService.searchTrips(query);
  return NextResponse.json(searchResults);
});
