import type {
  Building as InputBuilding,
  Floor as InputFloor,
  Corridor as InputCorridor,
  CorridorSide as InputCorridorSide,
  ConnectingRooms as InputConnectingRooms,
  FloorRoomType as InputRoomTypeAssignment,
  BuildingRoomType as InputBuildingRoomType,
} from "@/types/building";
import { Prisma, Building, Floor } from "@prisma/client";
import { db } from "../db";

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

    await updateBuildingRoomTypes(
      tx,
      buildingId,
      updatedData.buildingRoomTypes || []
    );

    const existingFloors = await tx.floor.findMany({
      where: { buildingId },
      include: {
        corridors: { include: { corridorSides: true } },
        connectingRooms: true,
        roomTypeAssignments: true,
      },
    });

    await updateFloors(
      tx,
      buildingId,
      updatedData.floors || [],
      existingFloors
    );

    return await tx.building.findUnique({
      where: { id: buildingId },
      include: {
        floors: {
          include: {
            corridors: { include: { corridorSides: true } },
            connectingRooms: true,
            roomTypeAssignments: true,
          },
        },
        buildingRoomTypes: true,
      },
    });
  });
}

async function updateBuildingRoomTypes(
  tx: Prisma.TransactionClient,
  buildingId: string,
  buildingRoomTypes: InputBuildingRoomType[]
): Promise<void> {
  const existingBuildingRoomTypes = await tx.buildingRoomType.findMany({
    where: { buildingId },
  });

  const updatedBuildingRoomTypeIds = buildingRoomTypes
    .filter((rt) => rt.dbId)
    .map((rt) => rt.dbId as string);

  for (const rt of existingBuildingRoomTypes) {
    if (!updatedBuildingRoomTypeIds.includes(rt.id)) {
      await tx.buildingRoomType.delete({ where: { id: rt.id } });
    }
  }

  for (const rt of buildingRoomTypes) {
    if (rt.dbId) {
      await tx.buildingRoomType.update({
        where: { id: rt.dbId },
        data: { roomTypeId: rt.roomTypeId },
      });
    } else {
      await tx.buildingRoomType.create({
        data: {
          building: { connect: { id: buildingId } },
          roomTypeId: rt.roomTypeId,
        },
      });
    }
  }
}

async function updateFloors(
  tx: Prisma.TransactionClient,
  buildingId: string,
  updatedFloors: InputFloor[],
  existingFloors: Floor[]
): Promise<void> {
  const existingFloorIds = existingFloors.map((floor) => floor.id);

  const updatedFloorIds = updatedFloors
    .filter((f) => f.dbId)
    .map((f) => f.dbId as string);

  for (const floorId of existingFloorIds) {
    if (!updatedFloorIds.includes(floorId)) {
      await tx.floor.delete({ where: { id: floorId } });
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
          roomTypeAssignments: {
            create: (floorData.roomTypeAssignments || []).map(
              (rta: InputRoomTypeAssignment) => ({
                roomNumber: rta.roomNumber,
                roomTypeId: rta.roomTypeId,
              })
            ),
          },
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

  await updateRoomTypeAssignments(tx, floorData);

  await updateConnectingRooms(tx, floorData);

  await updateCorridors(tx, floorData);
}

async function updateRoomTypeAssignments(
  tx: Prisma.TransactionClient,
  floorData: InputFloor
): Promise<void> {
  const floorId = floorData.dbId as string;

  const existingAssignments = await tx.floorRoomType.findMany({
    where: { floorId },
  });

  const updatedAssignmentIds = (floorData.roomTypeAssignments || [])
    .filter((rta) => rta.dbId)
    .map((rta) => rta.dbId as string);

  for (const assignment of existingAssignments) {
    if (!updatedAssignmentIds.includes(assignment.id)) {
      await tx.floorRoomType.delete({ where: { id: assignment.id } });
    }
  }

  for (const assignmentData of floorData.roomTypeAssignments || []) {
    if (assignmentData.dbId) {
      await tx.floorRoomType.update({
        where: { id: assignmentData.dbId },
        data: {
          roomNumber: assignmentData.roomNumber,
          roomTypeId: assignmentData.roomTypeId,
        },
      });
    } else {
      await tx.floorRoomType.create({
        data: {
          roomNumber: assignmentData.roomNumber,
          roomTypeId: assignmentData.roomTypeId,
          floor: { connect: { id: floorId } },
        },
      });
    }
  }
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
