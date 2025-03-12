import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateSession } from "@/lib/lucia";
import { buildingSchema } from "@/types/building";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";
import type {
  Building as InputBuilding,
  Floor as InputFloor,
  Corridor as InputCorridor,
  CorridorSide as InputCorridorSide,
  ConnectingRooms as InputConnectingRooms,
} from "@/types/building";
import {
  Prisma,
  Building,
  Floor,
  Corridor,
  CorridorSide,
  ConnectingRooms,
} from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const hostingId = searchParams.get("hostingId");

    if (!hostingId) {
      return NextResponse.json(
        { error: "L'ID de l'hébergement est requis" },
        { status: 400 }
      );
    }

    const buildings = await db.building.findMany({
      where: { hostingId },
      include: {
        floors: {
          include: {
            corridors: {
              include: {
                corridorSides: true,
              },
            },
            connectingRooms: true,
          },
        },
      },
    });

    const buildingsWithDbId = buildings.map((building) => ({
      ...building,
      dbId: building.id,
      floors: building.floors.map((floor) => ({
        ...floor,
        dbId: floor.id,
        corridors: floor.corridors.map((corridor) => ({
          ...corridor,
          dbId: corridor.id,
        })),
      })),
      connectingRooms: building.floors.map((floor) =>
        floor.connectingRooms.map((connectingRoom) => ({
          ...connectingRoom,
          dbId: connectingRoom.id,
        }))
      ),
    }));

    return NextResponse.json(buildingsWithDbId);
  } catch (error) {
    const prismaError = handlePrismaError(error);
    if (prismaError) {
      return NextResponse.json(
        { error: prismaError.error },
        { status: prismaError.status }
      );
    }

    logger({
      message: "Erreur lors de la récupération des bâtiments",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();

    const validatedData = buildingSchema.parse(body);

    let result: Building | null;

    if (validatedData.dbId) {
      result = await updateBuildingComplex(validatedData.dbId, validatedData);
    } else {
      const buildingData = {
        type: validatedData.type,
        name: validatedData.name,
        buildingNumber: validatedData.buildingNumber,
        totalRooms: validatedData.totalRooms,
        floorsCount: validatedData.floorsCount,
        hostingId: validatedData.hostingId,
        floors: {
          create: validatedData.floors.map((floor) => ({
            number: floor.number,
            side: floor.side,
            roomsCount: floor.roomsCount,
            corridorsCount: floor.corridorsCount,
            connectingRooms: {
              create: floor.connectingRooms.map((conn) => ({
                rooms: conn.rooms,
              })),
            },
            corridors: {
              create: floor.corridors.map((corridor) => ({
                corridorSides: {
                  create: corridor.corridorSides,
                },
              })),
            },
          })),
        },
      };

      result = await db.building.create({
        data: buildingData,
        include: {
          floors: {
            include: {
              corridors: {
                include: {
                  corridorSides: true,
                },
              },
              connectingRooms: true,
            },
          },
        },
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    const prismaError = handlePrismaError(error);
    if (prismaError) {
      return NextResponse.json(
        { error: prismaError.error },
        { status: prismaError.status }
      );
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation des données échouée", details: error.format() },
        { status: 400 }
      );
    }

    logger({
      message: "Erreur lors de la création/mise à jour du bâtiment",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const buildingId = searchParams.get("id");

    if (!buildingId) {
      return NextResponse.json(
        { error: "L'ID du bâtiment est requis" },
        { status: 400 }
      );
    }

    await db.building.delete({
      where: { id: buildingId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const prismaError = handlePrismaError(error);
    if (prismaError) {
      return NextResponse.json(
        { error: prismaError.error },
        { status: prismaError.status }
      );
    }

    logger({
      message: "Erreur lors de la suppression du bâtiment",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function updateBuildingComplex(
  buildingId: string,
  updatedData: InputBuilding
): Promise<Building | null> {
  return await db.$transaction(async (tx) => {
    await tx.building.update({
      where: { id: buildingId },
      data: {
        type: updatedData.type,
        name: updatedData.name,
        hostingId: updatedData.hostingId,
        buildingNumber: updatedData.buildingNumber,
        totalRooms: updatedData.totalRooms,
        floorsCount: updatedData.floorsCount,
      },
    });

    const existingFloors = await tx.floor.findMany({
      where: { buildingId },
      include: {
        corridors: { include: { corridorSides: true } },
        connectingRooms: true,
      },
    });

    await updateFloors(tx, buildingId, updatedData.floors, existingFloors);

    return await tx.building.findUnique({
      where: { id: buildingId },
      include: {
        floors: {
          include: {
            corridors: { include: { corridorSides: true } },
            connectingRooms: true,
          },
        },
      },
    });
  });
}

async function updateFloors(
  tx: Prisma.TransactionClient,
  buildingId: string,
  updatedFloors: InputFloor[],
  existingFloors: Array<
    Floor & {
      corridors: Array<Corridor & { corridorSides: CorridorSide[] }>;
      connectingRooms: ConnectingRooms[];
    }
  >
): Promise<void> {
  const updatedFloorIds = updatedFloors
    .filter((f) => f.dbId)
    .map((f) => f.dbId as string);

  for (const floor of existingFloors) {
    if (!updatedFloorIds.includes(floor.id)) {
      await tx.floor.delete({ where: { id: floor.id } });
    }
  }

  for (const floorData of updatedFloors) {
    if (floorData.dbId) {
      await updateFloor(tx, floorData);
    } else {
      await tx.floor.create({
        data: {
          number: floorData.number,
          side: floorData.side,
          roomsCount: floorData.roomsCount,
          corridorsCount: floorData.corridorsCount,
          building: { connect: { id: buildingId } },
          connectingRooms: {
            create: (floorData.connectingRooms || []).map(
              (cr: InputConnectingRooms) => ({
                rooms: cr.rooms,
              })
            ),
          },
          corridors: {
            create: (floorData.corridors || []).map(
              (corridorData: InputCorridor) => ({
                corridorSides: {
                  create: (corridorData.corridorSides || []).map(
                    (sideData: InputCorridorSide) => ({
                      type: sideData.type,
                      side: sideData.side,
                      fromRoom: sideData.fromRoom,
                      toRoom: sideData.toRoom,
                      view: sideData.view,
                    })
                  ),
                },
              })
            ),
          },
        },
      });
    }
  }
}

async function updateFloor(
  tx: Prisma.TransactionClient,
  floorData: InputFloor
): Promise<void> {
  await tx.floor.update({
    where: { id: floorData.dbId as string },
    data: {
      number: floorData.number,
      side: floorData.side,
      roomsCount: floorData.roomsCount,
      corridorsCount: floorData.corridorsCount,
    },
  });

  await updateConnectingRooms(tx, floorData);

  await updateCorridors(tx, floorData);
}

async function updateConnectingRooms(
  tx: Prisma.TransactionClient,
  floorData: InputFloor
): Promise<void> {
  const floorId = floorData.dbId as string;
  const existingCRs = await tx.connectingRooms.findMany({ where: { floorId } });
  const updatedCRIds = (floorData.connectingRooms || [])
    .filter((cr) => cr.dbId)
    .map((cr) => cr.dbId as string);

  for (const cr of existingCRs) {
    if (!updatedCRIds.includes(cr.id)) {
      await tx.connectingRooms.delete({ where: { id: cr.id } });
    }
  }

  for (const crData of floorData.connectingRooms || []) {
    if (crData.dbId) {
      await tx.connectingRooms.update({
        where: { id: crData.dbId },
        data: { rooms: crData.rooms },
      });
    } else {
      await tx.connectingRooms.create({
        data: { rooms: crData.rooms, floor: { connect: { id: floorId } } },
      });
    }
  }
}

async function updateCorridors(
  tx: Prisma.TransactionClient,
  floorData: InputFloor
): Promise<void> {
  const floorId = floorData.dbId as string;
  const existingCorridors = await tx.corridor.findMany({
    where: { floorId },
    include: { corridorSides: true },
  });
  const updatedCorridorIds = (floorData.corridors || [])
    .filter((c) => c.dbId)
    .map((c) => c.dbId as string);

  for (const corridor of existingCorridors) {
    if (!updatedCorridorIds.includes(corridor.id)) {
      await tx.corridor.delete({ where: { id: corridor.id } });
    }
  }

  for (const corridorData of floorData.corridors || []) {
    if (corridorData.dbId) {
      await updateCorridor(tx, corridorData);
    } else {
      await tx.corridor.create({
        data: {
          floor: { connect: { id: floorId } },
          corridorSides: {
            create: (corridorData.corridorSides || []).map(
              (sideData: InputCorridorSide) => ({
                type: sideData.type,
                side: sideData.side,
                fromRoom: sideData.fromRoom,
                toRoom: sideData.toRoom,
                view: sideData.view,
              })
            ),
          },
        },
      });
    }
  }
}

async function updateCorridor(
  tx: Prisma.TransactionClient,
  corridorData: InputCorridor
): Promise<void> {
  const corridorId = corridorData.dbId as string;
  const existingSides = await tx.corridorSide.findMany({
    where: { corridorId },
  });
  const updatedSideIds = (corridorData.corridorSides || [])
    .filter((s) => s.dbId)
    .map((s) => s.dbId as string);

  for (const side of existingSides) {
    if (!updatedSideIds.includes(side.id)) {
      await tx.corridorSide.delete({ where: { id: side.id } });
    }
  }

  for (const sideData of corridorData.corridorSides || []) {
    if (sideData.dbId) {
      await tx.corridorSide.update({
        where: { id: sideData.dbId },
        data: {
          type: sideData.type,
          side: sideData.side,
          fromRoom: sideData.fromRoom,
          toRoom: sideData.toRoom,
          view: sideData.view,
        },
      });
    } else {
      await tx.corridorSide.create({
        data: {
          type: sideData.type,
          side: sideData.side,
          fromRoom: sideData.fromRoom,
          toRoom: sideData.toRoom,
          view: sideData.view,
          corridor: { connect: { id: corridorId } },
        },
      });
    }
  }
}
