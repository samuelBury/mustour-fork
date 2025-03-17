import type {
  Building as InputBuilding,
  Floor as InputFloor,
  Corridor as InputCorridor,
  CorridorSide as InputCorridorSide,
  ConnectingRooms as InputConnectingRooms,
  FloorRoomType as InputRoomTypeAssignment,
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
  await updateCorridors(tx, floorData);

  await updateRoomTypeAssignments(tx, floorData);

  await updateConnectingRooms(tx, floorData);
}

async function updateRoomTypeAssignments(
  tx: Prisma.TransactionClient,
  floorData: InputFloor
): Promise<void> {
  const floorId = floorData.dbId as string;

  // Récupérer les corridors avec leurs côtés (sides)
  const corridors = await tx.corridor.findMany({
    where: { floorId },
    include: { corridorSides: true },
  });

  // Utiliser un Set pour collecter les numéros de chambres valides
  const validRoomNumbersSet = new Set<number>();

  for (const corridor of corridors) {
    for (const side of corridor.corridorSides) {
      const from = side.fromRoom || 0;
      const to = side.toRoom || 0;

      if (from <= 0 || to <= 0 || from > to) continue;

      switch (side.type) {
        case "following":
          for (let i = from; i <= to; i++) {
            validRoomNumbersSet.add(i);
          }
          break;
        case "even":
          for (let i = from; i <= to; i++) {
            if (i % 2 === 0) validRoomNumbersSet.add(i);
          }
          break;
        case "odd":
          for (let i = from; i <= to; i++) {
            if (i % 2 !== 0) validRoomNumbersSet.add(i);
          }
          break;
      }
    }
  }

  const validRoomNumbers = Array.from(validRoomNumbersSet);

  // Récupérer les affectations existantes pour le floor
  const existingAssignments = await tx.floorRoomType.findMany({
    where: { floorId },
  });

  // Construire un ensemble d'IDs pour les affectations mises à jour
  const updatedAssignmentIds = new Set<string>(
    (floorData.roomTypeAssignments || [])
      .filter((rta) => rta.dbId)
      .map((rta) => rta.dbId as string)
  );

  // Identifier les affectations à supprimer
  const assignmentsToDelete = existingAssignments.filter(
    (assignment) =>
      !validRoomNumbers.includes(assignment.roomNumber) ||
      (!updatedAssignmentIds.has(assignment.id) &&
        validRoomNumbers.includes(assignment.roomNumber))
  );

  // Supprimer les affectations en parallèle
  await Promise.all(
    assignmentsToDelete.map((assignment) =>
      tx.floorRoomType.delete({ where: { id: assignment.id } })
    )
  );

  // Traiter les affectations à créer ou mettre à jour
  await Promise.all(
    (floorData.roomTypeAssignments || [])
      .filter((assignmentData) =>
        validRoomNumbers.includes(assignmentData.roomNumber)
      )
      .map((assignmentData) => {
        if (assignmentData.dbId) {
          return tx.floorRoomType.update({
            where: { id: assignmentData.dbId },
            data: {
              roomNumber: assignmentData.roomNumber,
              roomTypeId: assignmentData.roomTypeId,
            },
          });
        } else {
          return tx.floorRoomType.create({
            data: {
              roomNumber: assignmentData.roomNumber,
              roomTypeId: assignmentData.roomTypeId,
              floor: { connect: { id: floorId } },
            },
          });
        }
      })
  );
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
