import { errors } from "@/app/constants/client";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";
import {
  processLinkedClients,
  upsertPayerLinks,
  upsertSecondaryAddresses,
  validateOrganizationAccess,
} from "@/lib/request";
import {
  formDataToObject,
  deleteAndUploadPhoto,
  deleteAndUploadDocuments,
} from "../util";

import { PrismaClient } from "@prisma/client";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { user } = await validateSession();

  if (!user) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  try {
    const hasAccess = await validateOrganizationAccess(user.id, id);

    if (!hasAccess) {
      return NextResponse.json(
        { code: errors.UNAUTHORIZED.code },
        { status: 401 }
      );
    }

    const formData = await formDataToObject(request);

    // Parse les données du formulaire

    const existingClient = await db.client.findFirst({
      where: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        address: formData.address,
        postalCode: formData.postalCode,
        city: formData.city,
        country: formData.country,
        NOT: {
          id,
        },
      },
    });

    if (existingClient) {
      return NextResponse.json(
        { code: errors.CLIENT_ALREADY_EXISTS.code },
        { status: 409 }
      );
    }

    const result = await db.$transaction(async (prisma: PrismaClient) => {
      const client = await prisma.client.findUnique({
        where: { id },
      });

      if (!client) {
        return {
          code: errors.CLIENT_NOT_FOUND.code,
          client: null,
          error: 404,
        };
      }

      const { secondaryAddressesToDelete } = formData;

      if (secondaryAddressesToDelete) {
        await prisma.secondaryAddress.deleteMany({
          where: { id: { in: secondaryAddressesToDelete } },
        });
      }

      const linkedClientsResults = await processLinkedClients({
        linkedClients: formData.linkedClients,
        mainClientStartNumber: client.startNumber,
        documentsToDelete: formData.documentsToDelete,
        prisma,
      });

      let photoUrl: string | undefined;
      if (formData.photoFile) {
        photoUrl = await deleteAndUploadPhoto({
          photoFile: formData.photoFile,
          entityId: id,
          entityType: "client",
          createdBy: user.id,
          prisma,
        });
      }

      // Gestion des documents
      await deleteAndUploadDocuments({
        documentFiles: formData.documentFiles,
        documentsToDelete: formData.documentsToDelete,
        entityId: id,
        entityType: "client",
        createdBy: user.id,
        prisma,
      });

      const updatedClient = await prisma.client.update({
        where: { id },
        data: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          civility: formData.civility,
          birthDate: formData.birthDate
            ? new Date(formData.birthDate)
            : undefined,
          birthPlace: formData.birthPlace,
          nationality: formData.nationality,
          profession: formData.profession,
          rating: formData.rating,
          ...(photoUrl && { photo: photoUrl }),
          address: formData.address,
          postalCode: formData.postalCode,
          city: formData.city,
          country: formData.country,
          phone: formData.phone,
          homePhone: formData.homePhone,
          officePhone: formData.officePhone,
          email: formData.email,
          info: formData.info,
        },
      });

      if (formData.secondaryAddresses.length > 0) {
        await upsertSecondaryAddresses({
          clientId: client.id,
          addresses: formData.secondaryAddresses,
          prisma,
        });
      }

      if (formData.linkedClients.length > 0) {
        await upsertPayerLinks({
          payerId: client.id,
          linkedClientsResults,
          linkedClients: formData.linkedClients,
          prisma,
        });
      }

      return updatedClient;
    });

    if ("error" in result) {
      return NextResponse.json(result, { status: result.error });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error: ", error.stack);
    }
    logger({
      message: "Error updating client",
      context: error,
    }).error();

    return NextResponse.json(
      { code: errors.SERVER_ERROR.code },
      { status: 500 }
    );
  }
}
