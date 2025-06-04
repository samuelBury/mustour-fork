import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import {
  deleteAndUploadPhoto,
  deletePhoto,
} from "@/lib/storageUtilities/photo";
import { formDataToObject } from "@/app/api/hostings/util";
import {
  generalInfosRepository,
  hostingRepository,
  variousInfosRepository,
  distanceRepository,
} from "@/lib/database";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { salleService } from "@/services/salle/salle.service";

const putRoute = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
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
    variousInfos,
    distances,
    postalCode,
    activities,
    restaurants,
    salles,
    ...rest
  } = data;

  if (variousInfos && variousInfos.length > 0) {
    await variousInfosRepository.upsertOrDelete(id, variousInfos);
  }

  if (distances && distances.length > 0) {
    await distanceRepository.upsertOrDelete(id, distances);
  }
  if (salles && salles.length > 0) {
    await salleService.upsertOrDelete(id, salles);
  }

  await hostingRepository.update(id, {
    ...rest,
    postalCode: postalCode.toString(),
    organizationId: user.organizationId,
  });

  await generalInfosRepository.upsert(id, {
    numberOfRooms,
    numberOfBeds,
    numberOfMaxPeople,
    numberOfBabyBeds,
  });

  const updatedHosting = await hostingRepository.findById(id, {
    generalInfos: true,
    salles: true,
  });

  return NextResponse.json(updatedHosting, { status: 200 });
};

export const PUT = withErrorHandling(putRoute);
