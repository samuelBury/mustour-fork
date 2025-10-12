import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";
import { errors } from "@/app/constants/client";

// Old imports - keeping commented for reference
// import {
//   checkClientExists,
//   processLinkedClients,
//   createMainClient,
//   createSecondaryAddresses,
//   createPayerLinks,
// } from "@/lib/request";
// import { generateClientReference } from "@/lib/reference";
// import {
//   formDataToObject,
//   deleteAndUploadPhoto,
//   deleteAndUploadDocuments,
// } from "./util";

// New entity system imports
import { entityService } from "@/services/entity/entity.service";
import { parseEntityFormData } from "@/lib/entity/utils/formDataParser";
import { EntityType } from "@/types/entity";

import { isEmpty } from "@/utils/checker";
import { PrismaClient } from "@prisma/client";

export async function POST(request: Request) {
  const { user } = await validateSession();

  if (!user) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  try {
    // Parse form data using new entity system
    const entityType: EntityType = "client";
    const input = await parseEntityFormData(request, entityType);

    // Use new entity service for creation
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

    /* OLD IMPLEMENTATION - KEPT FOR REFERENCE
    const input = await formDataToObject(request);

    const existingClient = await checkClientExists(input);
    if (existingClient) {
      return NextResponse.json(
        { code: errors.CLIENT_ALREADY_EXISTS.code },
        { status: 409 }
      );
    }

    const result = await db.$transaction(async (prisma: PrismaClient) => {
      const mainClientReference = await generateClientReference({
        organizationId: user.organizationId,
        isMainClient: true,
      });

      const client = await createMainClient({
        input,
        organizationId: user.organizationId,
        mainClientReference,
        prisma,
      });

      const photoUrl = input.photoFile
        ? await deleteAndUploadPhoto({
            photoFile: input.photoFile,
            entityId: client.id,
            entityType: "client",
            createdBy: user.id,
          })
        : undefined;

      if (photoUrl) {
        await prisma.client.update({
          where: { id: client.id },
          data: { photo: photoUrl },
        });
      }

      // Gestion des documents
      !isEmpty(input.documentFiles) &&
        (await deleteAndUploadDocuments({
          documentFiles: input.documentFiles,
          documentsToDelete: input.documentsToDelete,
          entityId: client.id,
          entityType: "client",
          createdBy: user.id,
          prisma,
        }));

      const linkedClientsResults = await processLinkedClients({
        linkedClients: input.linkedClients,
        mainClientStartNumber: client.startNumber,
      });

      await createSecondaryAddresses({
        clientId: client.id,
        addresses: input.secondaryAddresses,
        prisma,
      });

      await createPayerLinks({
        payerId: client.id,
        linkedClientsResults,
        linkedClients: input.linkedClients,
        prisma,
      });

      return client;
    });

    return NextResponse.json(result, { status: 201 });
    */
  } catch (error) {
    // its due to a prisma error with nextjs 15 and react 19
    if (error instanceof Error) {
      console.log("Error: ", error.stack);
    }

    logger({ message: `Error creating client`, context: error }).error();
    return NextResponse.json(
      { code: errors.SERVER_ERROR.code, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
