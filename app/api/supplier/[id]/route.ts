import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import { EntityType } from "@/types/entity";
import { entityService } from "@/services/entity/entity.service";
import { NextResponse } from "next/server";
import { parseEntityFormData } from "@/lib/entity/utils/formDataParser";
import { TRPCError } from "@trpc/server";

const PUT = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const { user } = await validateSession();

  const input = await parseEntityFormData(request, "supplier" as EntityType);
  const { id } = await params;

  const result = await entityService.update(
    "supplier" as EntityType,
    id,
    input,
    user.id
  );

  return NextResponse.json(result.data, { status: 200 });
};

const protectedPUT = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  PUT
);

export { protectedPUT as PUT };