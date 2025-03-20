import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { z } from "zod";
import { validateSession } from "@/lib/lucia";
import { errors } from "@/app/constants/errors";
import { isEmpty } from "@/utils/checker";

const assignRoomTypesSchema = z.object({
  buildingId: z.string(),
  roomTypeIds: z.array(
    z.object({
      id: z.string(),
      numberOfRoomsAllocatedBuilding: z.number().optional(),
    })
  ),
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
        id: { in: roomTypeIds.map((roomTypeId) => roomTypeId.id) },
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
            roomTypeId: roomTypeId.id,
            numberOfRoomsAllocated: roomTypeId.numberOfRoomsAllocatedBuilding,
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

    const building = await db.building.findFirst({
      where: {
        id: buildingId || "",
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!buildingId || !building) {
      const hostingId = request.nextUrl.searchParams.get("hostingId");
      if (!hostingId) {
        throw new Error("L'ID de l'hébergement est requis");
      }
      const roomTypes = await db.roomType.findMany({
        where: {
          hostingId,
        },
      });

      return NextResponse.json(roomTypes);
    }

    // Récupérer les associations avec les informations des types de chambres
    const buildingRoomTypes = await db.buildingRoomType.findMany({
      where: { buildingId },
      include: {
        roomType: {
          include: {
            equipmentOptions: true,
          },
        },
      },
    });

    if (isEmpty(buildingRoomTypes)) {
      const roomTypes = await db.roomType.findMany({
        where: {
          hostingId: building.hostingId,
        },
      });

      return NextResponse.json(roomTypes);
    }

    const formattedRoomTypes = buildingRoomTypes.map((brt) => {
      const { numberOfRoomsAllocated, ...rest } = brt as any;
      return {
        id: brt.id,
        dbId: brt.id,
        numberOfRoomsAllocatedBuilding: numberOfRoomsAllocated || 0,
        equipementOptionValues: brt.roomType.equipmentOptions.map((option) => ({
          name: option.name,
          value: option.value,
        })),
        ...rest.roomType,
      };
    });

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
