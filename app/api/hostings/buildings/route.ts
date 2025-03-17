import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateSession } from "@/lib/lucia";
import { buildingSchema } from "@/types/building";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";

import {
  Building,
  Floor,
  Corridor,
  ConnectingRooms,
  FloorRoomType,
} from "@prisma/client";
import { updateBuildingComplex } from "@/lib/database/buildings";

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
            roomTypeAssignments: true,
          },
        },
        buildingRoomTypes: true,
      },
    });

    const buildingsWithDbId = buildings.map(
      (
        building: Building & {
          floors: (Floor & {
            corridors: (Corridor & {
              corridorSides: any[];
            })[];
            connectingRooms: ConnectingRooms[];
            roomTypeAssignments: FloorRoomType[];
          })[];
          buildingRoomTypes: any[];
        }
      ) => ({
        ...building,
        dbId: building.id,
        floors: building.floors.map((floor) => ({
          ...floor,
          dbId: floor.id,
          corridors: floor.corridors.map((corridor) => ({
            ...corridor,
            dbId: corridor.id,
            corridorSides: corridor.corridorSides.map((side) => ({
              ...side,
              dbId: side.id,
            })),
          })),
          connectingRooms: floor.connectingRooms.map((connectingRoom) => ({
            ...connectingRoom,
            dbId: connectingRoom.id,
          })),
          roomTypeAssignments: floor.roomTypeAssignments.map((assignment) => ({
            ...assignment,
            dbId: assignment.id,
          })),
        })),
        roomTypes: building.buildingRoomTypes.map((roomType) => ({
          ...roomType,
          dbId: roomType.id,
        })),
      })
    );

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
            roomTypeAssignments: {
              create:
                floor.roomTypeAssignments?.map((assignment) => ({
                  roomNumber: assignment.roomNumber,
                  roomTypeId: assignment.roomTypeId,
                })) || [],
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
              roomTypeAssignments: true,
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
