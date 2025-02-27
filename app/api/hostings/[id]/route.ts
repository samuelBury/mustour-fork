import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import {
  deleteAndUploadPhoto,
  deletePhoto,
} from "@/lib/storageUtilities/photo";
import { formDataToObject } from "@/app/api/hostings/util";
import { generalInfosRepository, hostingRepository } from "@/lib/database";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { user } = await validateSession();

    const existingHosting = await hostingRepository.findById(id);
    if (!existingHosting) {
      return NextResponse.json(
        { error: "Hébergement non trouvé" },
        { status: 404 }
      );
    }

    if (existingHosting.organizationId !== user.organizationId) {
      return NextResponse.json(
        { error: "Vous n'avez pas l'autorisation de modifier cet hébergement" },
        { status: 403 }
      );
    }

    const { data, photo } = await formDataToObject(request);

    if (photo instanceof File) {
      const url = await deleteAndUploadPhoto({
        photoFile: photo,
        entityId: id,
        entityType: "hosting",
        createdBy: user.id,
        prisma: db,
      });

      if (url) {
        data.photo = url;
      }
    } else if (data.deletePhoto === "true") {
      if (existingHosting.photo) {
        await deletePhoto({
          entityId: id,
          entityType: "hosting",
          prisma: db,
        });
        data.photo = null;
      }
    }

    delete data.deletePhoto;
    delete data.organizationId;

    const {
      numberOfRooms,
      numberOfBeds,
      numberOfMaxPeople,
      numberOfBabyBeds,
      ...rest
    } = data;

    const updateData = {
      ...rest,
      organization: {
        connect: { id: user.organizationId },
      },
    };

    try {
      const hosting = await hostingRepository.update(id, updateData);

      await generalInfosRepository.upsert(id, {
        numberOfRooms,
        numberOfBeds,
        numberOfMaxPeople,
        numberOfBabyBeds,
      });

      return NextResponse.json(hosting, { status: 200 });
    } catch (error) {
      logger({
        message: "Error updating hosting",
        context: error,
      }).error();
    }
  } catch (error) {
    logger({
      message: "Error updating hosting",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
