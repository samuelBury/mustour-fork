import { db } from "@/lib/database/db";
import { mutationManager } from "@/lib/database/mutation-manager";
import { PricingType } from "@prisma/client";
import { computeCrudOperations } from "@/lib/utils/crud-operations";

interface CreateRoomAvailabilityInput {
  periodId?: string | null;
  subPeriodId?: string | null;
  roomTypeId: string;
  quantity: number;
  pricingType: PricingType;
}

interface UpdateRoomAvailabilityInput {
  id: string;
  quantity: number;
}

export const createRoomAvailability = async (
  data: CreateRoomAvailabilityInput
) => {
  return await mutationManager.execute({
    tableName: "RoomAvailability",
    operation: "create",
    data: {
      ...(data.periodId && {
        period: {
          connect: { id: data.periodId },
        },
      }),
      ...(data.subPeriodId && {
        subPeriod: {
          connect: { id: data.subPeriodId },
        },
      }),
      roomType: {
        connect: { id: data.roomTypeId },
      },
      quantity: data.quantity,
      pricingType: data.pricingType,
    },
  });
};

export const updateRoomAvailability = async (
  data: UpdateRoomAvailabilityInput
) => {
  return await mutationManager.execute({
    tableName: "RoomAvailability",
    operation: "update",
    where: { id: data.id },
    data: {
      quantity: data.quantity,
    },
  });
};

export const deleteRoomAvailability = async (id: string) => {
  return await mutationManager.execute({
    tableName: "RoomAvailability",
    operation: "delete",
    where: { id },
  });
};

export const upsertRoomAvailability = async (
  data: CreateRoomAvailabilityInput
) => {
  return await mutationManager.execute({
    tableName: "RoomAvailability",
    operation: "upsert",
    where: {
      periodId_subPeriodId_roomTypeId_pricingType_allotmentCompanyId: {
        periodId: data.periodId || null,
        subPeriodId: data.subPeriodId || null,
        roomTypeId: data.roomTypeId,
        pricingType: data.pricingType,
        allotmentCompanyId: null,
      },
    },
    create: {
      ...(data.periodId && {
        period: {
          connect: { id: data.periodId },
        },
      }),
      ...(data.subPeriodId && {
        subPeriod: {
          connect: { id: data.subPeriodId },
        },
      }),
      roomType: {
        connect: { id: data.roomTypeId },
      },
      quantity: data.quantity,
      pricingType: data.pricingType,
    },
    update: {
      quantity: data.quantity,
    },
  });
};

interface BulkUpdateRoomAvailabilitiesInput {
  periodId?: string | null;
  subPeriodId?: string | null;
  pricingType: PricingType;
  availabilities: Array<{
    roomTypeId: string;
    roomTypeName?: string;
    quantity: number;
    selected: boolean;
    dbId?: string;
    totalRooms?: number;
  }>;
}

export const bulkUpdateRoomAvailabilities = async (
  data: BulkUpdateRoomAvailabilitiesInput
) => {
  const { periodId, subPeriodId, pricingType, availabilities } = data;

  // Get existing availabilities
  const existingAvailabilities = await db.roomAvailability.findMany({
    where: {
      periodId: periodId || null,
      subPeriodId: subPeriodId || null,
      pricingType,
    },
  });

  // Filter selected availabilities
  const selectedAvailabilities = availabilities.filter((a) => a.selected);

  // Compute CRUD operations
  const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
    existingItems: existingAvailabilities,
    newItems: selectedAvailabilities,
    getExistingId: (item) => item.id,
    getNewId: (item) => item.dbId,
  });

  // Execute mutations in transaction
  const mutations = [];

  // Delete
  for (const id of idsToDelete) {
    mutations.push({
      tableName: "RoomAvailability" as const,
      operation: "delete" as const,
      where: { id },
    });
  }

  // Create
  for (const availability of toCreate) {
    mutations.push({
      tableName: "RoomAvailability" as const,
      operation: "create" as const,
      data: {
        ...(periodId && {
          period: {
            connect: { id: periodId },
          },
        }),
        ...(subPeriodId && {
          subPeriod: {
            connect: { id: subPeriodId },
          },
        }),
        roomType: {
          connect: { id: availability.roomTypeId },
        },
        quantity: availability.quantity,
        pricingType,
      },
    });
  }

  // Update
  for (const availability of toUpdate) {
    if (availability.dbId) {
      mutations.push({
        tableName: "RoomAvailability" as const,
        operation: "update" as const,
        where: { id: availability.dbId },
        data: {
          quantity: availability.quantity,
        },
      });
    }
  }

  if (mutations.length > 0) {
    return await mutationManager.executeTransaction(mutations);
  }

  return [];
};

export const deleteAllRoomAvailabilitiesByPeriod = async (
  periodId: string,
  pricingType?: PricingType
) => {
  return await db.roomAvailability.deleteMany({
    where: {
      periodId,
      subPeriodId: null,
      ...(pricingType && { pricingType }),
    },
  });
};

export const deleteAllRoomAvailabilitiesBySubPeriod = async (
  subPeriodId: string,
  pricingType?: PricingType
) => {
  return await db.roomAvailability.deleteMany({
    where: {
      subPeriodId,
      ...(pricingType && { pricingType }),
    },
  });
};
