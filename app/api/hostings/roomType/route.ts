import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { RoomTypeService } from "./service";
import { formDataToRoomTypeInput } from "./util";

const ERRORS = {
  UNAUTHORIZED: { code: "UNAUTHORIZED", message: "Non autorisé" },
  HOSTING_NOT_FOUND: {
    code: "HOSTING_NOT_FOUND",
    message: "Hébergement non trouvé",
  },
  ROOM_TYPE_NOT_FOUND: {
    code: "ROOM_TYPE_NOT_FOUND",
    message: "Type de chambre non trouvé",
  },
  SERVER_ERROR: { code: "SERVER_ERROR", message: "Erreur serveur" },
  INVALID_REQUEST: { code: "INVALID_REQUEST", message: "Requête invalide" },
};

export async function POST(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    const hostingId = request.nextUrl.searchParams.get("hostingId");
    if (!hostingId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID de l'hébergement est requis",
        },
        { status: 400 }
      );
    }

    const hosting = await db.hosting.findFirst({
      where: {
        id: hostingId,
        organizationId: user.organizationId,
      },
    });

    if (!hosting) {
      return NextResponse.json(
        { error: ERRORS.HOSTING_NOT_FOUND },
        { status: 404 }
      );
    }

    const roomTypeInput = await formDataToRoomTypeInput(
      request,
      hostingId,
      user.id
    );

    const roomTypeService = new RoomTypeService();
    const result = await roomTypeService.saveRoomType(roomTypeInput);

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    logger({
      message: "Error creating/updating room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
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
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    const roomTypeId = request.nextUrl.searchParams.get("id");

    if (roomTypeId) {
      const roomType = await db.roomType.findFirst({
        where: {
          id: roomTypeId,
          hosting: { organizationId: user.organizationId },
        },
        orderBy: { updatedAt: "desc" },
        include: {
          regularBeds: true,
          extraBeds: true,
          photos: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
          sections: {
            include: {
              regularBeds: true,
              extraBeds: true,
            },
          },
        },
      });

      if (!roomType) {
        return NextResponse.json(
          { error: ERRORS.ROOM_TYPE_NOT_FOUND },
          { status: 404 }
        );
      }

      const buildingAllocations = await db.buildingRoomType.groupBy({
        by: ["roomTypeId"],
        _sum: { numberOfRoomsAllocated: true },
        where: {
          roomTypeId,

          building: { hostingId: roomType.hostingId },
        },
      });
      let buildingAllocated = 0;
      if (buildingAllocations.length > 0) {
        buildingAllocated =
          buildingAllocations[0]._sum.numberOfRoomsAllocated ?? 0;
      }

      const floorAllocations = await db.floorRoomType.groupBy({
        by: ["roomTypeId"],
        _count: { roomTypeId: true },
        where: {
          roomTypeId,
          floor: { building: { hostingId: roomType.hostingId } },
        },
      });
      let floorAllocated = 0;
      if (floorAllocations.length > 0) {
        floorAllocated = floorAllocations[0]._count.roomTypeId;
      }

      const allocated =
        buildingAllocated > 0 ? buildingAllocated : floorAllocated;
      const totalRooms = roomType.numberOfRoomsAllocated ?? 0;
      const roomsLeftToAllocate = Math.max(totalRooms - allocated, 0);

      const roomTypeWithExtra = {
        ...roomType,
        photos: roomType.photos.map((photo: any) => ({
          ...photo,
          dbId: photo.id,
        })),
        equipementOptionValues: roomType.equipmentOptions.map(
          (option: any) => ({
            name: option.name,
            value: option.value,
          })
        ),
        allocatedRooms: allocated,
        roomsLeftToAllocate,
      };

      return NextResponse.json(roomTypeWithExtra);
    }

    const hostingId = request.nextUrl.searchParams.get("hostingId");
    if (!hostingId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID de l'hébergement est requis",
        },
        { status: 400 }
      );
    }

    const hosting = await db.hosting.findFirst({
      where: {
        id: hostingId,
        organizationId: user.organizationId,
      },
    });
    if (!hosting) {
      return NextResponse.json(
        { error: ERRORS.HOSTING_NOT_FOUND },
        { status: 404 }
      );
    }

    const roomTypes = await db.roomType.findMany({
      where: { hostingId },
      include: {
        regularBeds: true,
        extraBeds: true,
        photos: true,
        equipmentOptions: true,
        options: true,
        supplyEquipment: true,
        sections: {
          include: {
            regularBeds: true,
            extraBeds: true,
          },
        },
      },
    });

    const buildingAllocations = await db.buildingRoomType.groupBy({
      by: ["roomTypeId"],
      _sum: { numberOfRoomsAllocated: true },
      where: {
        building: { hostingId },
      },
    });

    const buildingAllocMap: Record<string, number> = {};
    buildingAllocations.forEach((alloc) => {
      buildingAllocMap[alloc.roomTypeId] =
        alloc._sum.numberOfRoomsAllocated ?? 0;
    });

    const floorAllocations = await db.floorRoomType.groupBy({
      by: ["roomTypeId"],
      _count: { roomTypeId: true },
      where: {
        floor: { building: { hostingId } },
      },
    });

    const floorAllocMap: Record<string, number> = {};
    floorAllocations.forEach((alloc) => {
      floorAllocMap[alloc.roomTypeId] = alloc._count.roomTypeId;
    });

    const roomTypesWithExtra = roomTypes.map((rt) => {
      const totalRooms = rt.numberOfRoomsAllocated ?? 0;
      const buildingAllocated = buildingAllocMap[rt.id] ?? 0;

      const alreadyAssignedRooms =
        buildingAllocated > 0 ? buildingAllocated : floorAllocMap[rt.id] ?? 0;
      const leftRoomsToAssign = Math.max(totalRooms - alreadyAssignedRooms, 0);
      return {
        ...rt,
        photos: rt.photos.map((photo: any) => ({
          ...photo,
          dbId: photo.id,
        })),
        equipementOptionValues: rt.equipmentOptions.map((option: any) => ({
          name: option.name,
          value: option.value,
        })),
        leftRoomsToAssign,
      };
    });

    return NextResponse.json(roomTypesWithExtra);
  } catch (error) {
    logger({
      message: "Error fetching room type(s)",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    const roomTypeId = request.nextUrl.searchParams.get("id");
    if (!roomTypeId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID du type de chambre est requis",
        },
        { status: 400 }
      );
    }

    const roomType = await db.roomType.findFirst({
      where: {
        id: roomTypeId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!roomType) {
      return NextResponse.json(
        { error: ERRORS.ROOM_TYPE_NOT_FOUND },
        { status: 404 }
      );
    }

    const roomTypeService = new RoomTypeService();
    await roomTypeService.deleteRoomType(roomTypeId);

    return NextResponse.json({ success: true });
  } catch (error) {
    logger({
      message: "Error deleting room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    const roomTypeId = request.nextUrl.searchParams.get("id");
    if (!roomTypeId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID du type de chambre est requis",
        },
        { status: 400 }
      );
    }

    const roomType = await db.roomType.findFirst({
      where: {
        id: roomTypeId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
      include: {
        hosting: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!roomType) {
      return NextResponse.json(
        { error: ERRORS.ROOM_TYPE_NOT_FOUND },
        { status: 404 }
      );
    }

    const roomTypeInput = await formDataToRoomTypeInput(
      request,
      roomType.hosting.id,
      user.id
    );

    roomTypeInput.formData.id = roomTypeId;

    console.log("roomTypeInput", JSON.stringify(roomTypeInput, null, 2));

    const roomTypeService = new RoomTypeService();
    const result = await roomTypeService.saveRoomType(roomTypeInput);

    return NextResponse.json(result);
  } catch (error) {
    logger({
      message: "Error updating room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    const roomTypeId = request.nextUrl.searchParams.get("id");
    if (!roomTypeId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID du type de chambre est requis",
        },
        { status: 400 }
      );
    }

    const roomType = await db.roomType.findFirst({
      where: {
        id: roomTypeId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!roomType) {
      return NextResponse.json(
        { error: ERRORS.ROOM_TYPE_NOT_FOUND },
        { status: 404 }
      );
    }

    const roomTypeService = new RoomTypeService();
    const duplicatedRoomType = await roomTypeService.duplicateRoomType(
      roomTypeId,
      user.id
    );

    return NextResponse.json(duplicatedRoomType, { status: 201 });
  } catch (error) {
    logger({
      message: "Error duplicating room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}
