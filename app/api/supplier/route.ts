import { withHandlers } from "@/lib/handlers";
import { validateSession } from "@/lib/lucia";
import { entityService } from "@/services/entity/entity.service";
import { EntityType } from "@/types/entity";
import { NextResponse } from "next/server";
import { parseEntityFormData } from "@/lib/entity/utils/formDataParser";
import { errors } from "@/app/constants/client";
import { logger } from "@/utils/logger";

async function POST(request: Request) {
  const { user } = await validateSession();

  try {
    // Parse form data using entity system
    const entityType: EntityType = "supplier";
    const input = await parseEntityFormData(request, entityType);

    // Use entity service for creation
    const result = await entityService.create(
      entityType,
      input,
      user.organizationId,
      user.id
    );

    if (!result.success) {
      const statusCode = result.code === "ENTITY_ALREADY_EXISTS" ? 409 : 500;
      return NextResponse.json(
        { code: result.code || errors.SERVER_ERROR.code, error: result.error },
        { status: statusCode }
      );
    }

    return NextResponse.json(result.data, { status: 201 });
  } catch (error) {
    logger({
      message: `Error creating supplier`,
      context: error,
    }).error();
    return NextResponse.json(
      { code: errors.SERVER_ERROR.code, error: "Internal server error" },
      { status: 500 }
    );
  }
}

const protectedPOST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  POST
);

export { protectedPOST as POST };