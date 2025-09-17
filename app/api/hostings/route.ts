import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { uploadPhoto } from "@/lib/storageUtilities/photo";
import { formDataToObject } from "@/app/api/hostings/util";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { salleService } from "@/services/salle/salle.service";
import { activityService } from "@/services/activity/activity.service";
import { restaurantService } from "@/services/restaurant/restaurant.service";
import { personnelService } from "@/services/hosting/personnel.service";
import { distanceRepository } from "@/lib/database";
import { afterHostingCreated } from "@/services/age-types/afterHooks";

export const POST = withErrorHandling(async (request: Request) => {
  try {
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

    const { data, photo, tripId } = await formDataToObject(request);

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

    const hosting = await db.hosting.create({
      data: {
        title: data.title,
        address: data.address,
        city: data.city,
        postalCode: postalCode.toString(),
        country: data.country,
        region: data.region,
        hostingType: data.hostingType,
        stars: data.stars,
        ...rest,
        organization: {
          connect: { id: user.organizationId },
        },
        generalInfos: {
          create: {
            numberOfRooms,
            numberOfBeds,
            numberOfMaxPeople,
            numberOfBabyBeds,
          },
        },
        variousInfos: {
          create: variousInfos.map((info: { key: string; value: string }) => ({
            key: info.key,
            value: info.value,
          })),
        },
      },
    });

    if (photo) {
      try {
        const url = await uploadPhoto({
          photoFile: photo,
          entityId: hosting.id,
          entityType: "hosting",
          createdBy: user.id,
        });
        await db.hosting.update({
          where: { id: hosting.id },
          data: { photo: url },
        });
      } catch (error) {
        logger({
          message: "Error uploading photo",
          context: error,
        }).error();
      }
    }

    // Traitement des distances
    if (distances && distances.length > 0) {
      try {
        await distanceRepository.upsertOrDelete(hosting.id, distances);
      } catch (error) {
        logger({
          message: "Error saving distances",
          context: error,
        }).error();
      }
    }

    // Traitement des salles
    if (salles && salles.length > 0) {
      try {
        await salleService.upsertOrDelete(hosting.id, salles);
      } catch (error) {
        logger({
          message: "Error saving salles",
          context: error,
        }).error();
      }
    }

    // Traitement des activités
    if (activities && activities.length > 0) {
      try {
        await activityService.upsertOrDelete(hosting.id, activities);
      } catch (error) {
        logger({
          message: "Error saving activities",
          context: error,
        }).error();
      }
    }

    // Traitement des restaurants
    if (restaurants && restaurants.length > 0) {
      try {
        await restaurantService.upsertOrDelete(hosting.id, restaurants);
      } catch (error) {
        logger({
          message: "Error saving restaurants",
          context: error,
        }).error();
      }
    }

    // Traitement du personnel
    if (personnel && personnel.length > 0) {
      try {
        await personnelService.upsertOrDelete(hosting.id, personnel);
      } catch (error) {
        logger({
          message: "Error saving personnel",
          context: error,
        }).error();
      }
    }

    // Appeler le hook après la création de l'hébergement
    await afterHostingCreated(hosting.id, user.organizationId, tripId);

    return NextResponse.json(hosting);
  } catch (error) {
    const errorHandler = handlePrismaError(error);
    if (errorHandler) {
      return NextResponse.json(errorHandler.error, {
        status: errorHandler.status,
      });
    }

    logger({
      message: "Error creating hosting",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
});
