import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";

export function withCheckAuth(
  handler: (
    request: Request,
    { params }: { params?: Promise<{ [key: string]: string }> }
  ) => Promise<NextResponse>
) {
  return async (
    request: Request,
    { params }: { params?: Promise<{ [key: string]: string }> }
  ): Promise<NextResponse> => {
    const { user } = await validateSession();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return await handler(request, { params });
  };
}
