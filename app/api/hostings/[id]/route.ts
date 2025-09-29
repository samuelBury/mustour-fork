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
import { activityService } from "@/services/activity/activity.service";
import { restaurantService } from "@/services/restaurant/restaurant.service";
import { personnelService } from "@/services/hosting/personnel.service";
import { logger } from "@/utils/logger";
import { tripLinkingService } from "@/services/trip/tripLinking.service";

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

  const { data, photo, tripId } = await formDataToObject(request);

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
    personnel,
    ...rest
  } = data;

  if (variousInfos && variousInfos.length > 0) {
    await variousInfosRepository.upsertOrDelete(id, variousInfos);
  }

  if (distances && distances.length > 0) {
    await distanceRepository.upsertOrDelete(id, distances);
  }
  if (salles && salles.length > 0) {
    try {
      await salleService.upsertOrDelete(id, salles);
    } catch (error) {
      logger({
        message: "Error saving salles",
        context: error,
      }).error();
    }
  }

  if (activities && activities.length > 0) {
    try {
      await activityService.upsertOrDelete(id, activities);
    } catch (error) {
      logger({
        message: "Error saving activities",
        context: error,
      }).error();
    }
  }

  if (restaurants && restaurants.length > 0) {
    try {
      await restaurantService.upsertOrDelete(id, restaurants);
    } catch (error) {
      logger({
        message: "Error saving restaurants",
        context: error,
      }).error();
    }
  }

  if (personnel && personnel.length > 0) {
    try {
      await personnelService.upsertOrDelete(id, personnel);
    } catch (error) {
      console.log("error personnel", JSON.stringify(error, null, 2));
      logger({
        message: "Error saving personnel",
        context: error,
      }).error();
    }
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

  // Gestion de l'association avec le trip si fourni
  if (tripId && typeof tripId === "string") {
    const linkResult = await tripLinkingService.updateOrCreateHostingLink({
      hostingId: id,
      tripId,
    });

    if (!linkResult.success) {
      logger({
        message: "Failed to update/create hosting-trip link",
        context: {
          hostingId: id,
          tripId,
          error: linkResult,
        },
      }).error();
    }
  }

  const updatedHosting = await hostingRepository.findById(id, {
    generalInfos: true,
    salles: true,
    activities: true,
    restaurants: true,
  });

  return NextResponse.json(updatedHosting, { status: 200 });
};

export const PUT = withErrorHandling(putRoute);
