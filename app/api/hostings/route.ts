import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { uploadPhoto } from "@/lib/storageUtilities/photo";
import { HostingType } from "@/types/hosting";
import { formDataToObject } from "@/app/api/hostings/util";
import { hostingRepository } from "@/lib/database";
export async function POST(request: Request) {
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

    // Extraire les données du formulaire
    const { data, photo } = await formDataToObject(request);

    const {
      numberOfRooms,
      numberOfBeds,
      numberOfMaxPeople,
      numberOfBabyBeds,
      ...rest
    } = data;

    // Vérifier si un hébergement avec le même nom et la même adresse existe déjà
    const existingHosting = await hostingRepository.findByOrganization(
      user.organizationId
    );

    if (existingHosting) {
      return NextResponse.json(
        { error: "Un hébergement avec ce nom et cette adresse existe déjà" },
        { status: 409 }
      );
    }

    // Créer le nouvel hébergement
    const hosting = await db.hosting.create({
      data: {
        title: data.title,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        country: data.country,
        region: data.region,
        stars: data.stars,
        hostingType: data.hostingType,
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

    return NextResponse.json(hosting);
  } catch (error) {
    logger({
      message: "Error creating hosting",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
