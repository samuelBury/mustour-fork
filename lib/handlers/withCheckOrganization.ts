import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";

export function withCheckOrganization(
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

    if (!user.organizationId) {
      return NextResponse.json(
        { error: "User not associated with any organization" },
        { status: 400 }
      );
    }

    return await handler(request, { params });
  };
}
