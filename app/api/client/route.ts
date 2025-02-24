import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";
import { errors } from "@/app/constants/client";
import {
  checkClientExists,
  processLinkedClients,
  createMainClient,
  createSecondaryAddresses,
  createPayerLinks,
} from "@/lib/request";
import { generateClientReference } from "@/lib/reference";
import {
  formDataToObject,
  deleteAndUploadPhoto,
  deleteAndUploadDocuments,
} from "./util";

import { isEmpty } from "@/utils/checker";
import { PrismaClient } from "@prisma/client";

export async function POST(request: Request) {
  const { user } = await validateSession();
  const input = await formDataToObject(request);

  if (!user) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  try {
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
  } catch (error) {
    // its due to a prisma error with nextjs 15 and react 19
    if (error instanceof Error) {
      console.log("Error: ", error.stack);
    }

    logger({ message: `Error creating client`, context: error }).error();
    return NextResponse.json(
      { code: errors.SERVER_ERROR.code, error: error.message },
      { status: 500 }
    );
  }
}
