import { NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import { getRoomTypesByHostingId } from "@/services/hosting/hosting.service";

export const GET = withHandlers(
  ["errorHandling", "checkOrganization"],
  async (request: Request) => {
    const url = new URL(request.url);
    const hostingId = url.searchParams.get("hostingId");

    if (!hostingId) {
      return NextResponse.json(
        { error: "L'ID de l'hébergement est requis" },
        { status: 400 }
      );
    }

    const roomTypes = await getRoomTypesByHostingId(hostingId);

    return NextResponse.json(roomTypes);
  }
);
