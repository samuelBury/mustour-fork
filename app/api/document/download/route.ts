import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    await validateSession();
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const response = await fetch(url);
    const blob = await response.blob();

    return new Response(blob, {
      headers: {
        "Content-Type": blob.type,
        "Content-Disposition": "attachment",
      },
    });
  } catch (error) {
    logger({
      message: "Failed to download document",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to download document" },
      { status: 500 }
    );
  }
}
