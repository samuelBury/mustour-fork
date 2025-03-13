import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { z } from "zod";
import { validateSession } from "@/lib/lucia";
import { errors } from "@/app/constants/errors";

const assignRoomTypesSchema = z.object({
  buildingId: z.string(),
  roomTypeIds: z.array(z.string()),
});

export async function POST(request: NextRequest) {
  try {
    const { user } = await validateSession();

    const body = await request.json();
    const { buildingId, roomTypeIds } = assignRoomTypesSchema.parse(body);

    // Vérifier que le bâtiment existe et appartient à l'organisation de l'utilisateur
    const building = await db.building.findFirst({
      where: {
        id: buildingId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!building) {
      return NextResponse.json(
        { error: errors.NOT_FOUND.code },
        { status: 404 }
      );
    }

    // Vérifier que tous les types de chambres existent et appartiennent à l'hébergement du bâtiment
    const roomTypes = await db.roomType.findMany({
      where: {
        id: { in: roomTypeIds },
        hostingId: building.hostingId,
      },
    });

    if (roomTypes.length !== roomTypeIds.length) {
      return NextResponse.json(
        { error: errors.NOT_FOUND.code },
        { status: 404 }
      );
    }

    // Supprimer les associations existantes
    await db.buildingRoomType.deleteMany({
      where: { buildingId },
    });

    // Créer les nouvelles associations
    const createdAssociations = await Promise.all(
      roomTypeIds.map((roomTypeId) =>
        db.buildingRoomType.create({
          data: {
            buildingId,
            roomTypeId,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      data: createdAssociations,
    });
  } catch (error) {
    logger({
      message: "Error assigning room types to building",
      context: error,
    }).error();

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: errors.INVALID_DATA.code, details: error.format() },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: errors.SERVER_ERROR.code,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user } = await validateSession();

    const buildingId = request.nextUrl.searchParams.get("buildingId");
    if (!buildingId) {
      return NextResponse.json(
        {
          error: errors.INVALID_DATA.code,
          message: "L'ID du bâtiment est requis",
        },
        { status: 400 }
      );
    }

    // Vérifier que le bâtiment existe et appartient à l'organisation de l'utilisateur
    const building = await db.building.findFirst({
      where: {
        id: buildingId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!building) {
      return NextResponse.json(
        { error: errors.NOT_FOUND.code },
        { status: 404 }
      );
    }

    // Récupérer les associations avec les informations des types de chambres
    const buildingRoomTypes = await db.buildingRoomType.findMany({
      where: { buildingId },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    const formattedRoomTypes = buildingRoomTypes.map((brt) => ({
      id: brt.id,
      dbId: brt.id,
      roomTypeId: brt.roomTypeId,
      roomTypeName: brt.roomType.name,
      roomType: brt.roomType,
    }));

    return NextResponse.json(formattedRoomTypes);
  } catch (error) {
    logger({
      message: "Error fetching building room types",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: errors.SERVER_ERROR.code,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}
