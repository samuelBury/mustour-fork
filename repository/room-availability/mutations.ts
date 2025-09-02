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
  pricingDateId?: string | null;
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
      ...(data.pricingDateId && {
        pricingDate: {
          connect: { id: data.pricingDateId },
        },
      }),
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

interface BulkUpdateRoomAvailabilitiesInput {
  periodId?: string | null;
  subPeriodId?: string | null;
  pricingType: PricingType;
  pricingDateId?: string;
  pricingDate?: string;
  availabilities: Array<{
    roomTypeId: string;
    roomTypeName?: string;
    quantity: number;
    selected: boolean;
    dbId?: string;
    totalRooms?: number;
  }>;
}

/**
 * Met à jour les disponibilités des chambres
 * Pour SALE : utilise RoomAvailability sans date
 * Pour PURCHASE/ALLOTMENT : utilise RoomAvailability avec pricingDateId
 */
export const bulkUpdateRoomAvailabilities = async (
  data: BulkUpdateRoomAvailabilitiesInput
) => {
  const { periodId, subPeriodId, pricingType, pricingDate, availabilities } = data;
  
  return await db.$transaction(async (tx) => {
    let pricingDateId: string | null = null;
    
    // Pour PURCHASE et ALLOTMENT, gérer la PricingDate
    if (pricingDate && pricingType !== PricingType.SALE) {
      const date = new Date(pricingDate);
      
      // Chercher ou créer la PricingDate
      const existingPricingDate = await tx.pricingDate.findFirst({
        where: {
          date,
          pricingType,
          periodId: periodId || null,
          subPeriodId: subPeriodId || null,
        },
      });
      
      if (existingPricingDate) {
        pricingDateId = existingPricingDate.id;
      } else {
        const newPricingDate = await tx.pricingDate.create({
          data: {
            date,
            pricingType,
            ...(periodId && { period: { connect: { id: periodId } } }),
            ...(subPeriodId && { subPeriod: { connect: { id: subPeriodId } } }),
          },
        });
        pricingDateId = newPricingDate.id;
      }
    }
    
    // Récupérer les disponibilités existantes
    const existingAvailabilities = await tx.roomAvailability.findMany({
      where: {
        periodId: periodId || null,
        subPeriodId: subPeriodId || null,
        pricingType,
        pricingDateId: pricingDateId || null,
      },
    });
    
    // Filtrer les chambres sélectionnées
    const selectedAvailabilities = availabilities.filter((a) => a.selected);
    
    // Calculer les opérations CRUD
    const { toCreate, toUpdate, idsToDelete } = computeCrudOperations({
      existingItems: existingAvailabilities,
      newItems: selectedAvailabilities,
      getExistingId: (item) => item.id,
      getNewId: (item) => item.dbId,
    });
    
    // Supprimer les anciennes entrées
    if (idsToDelete.length > 0) {
      await tx.roomAvailability.deleteMany({
        where: {
          id: { in: idsToDelete },
        },
      });
    }
    
    // Créer les nouvelles entrées
    if (toCreate.length > 0) {
      await tx.roomAvailability.createMany({
        data: toCreate.map((availability) => ({
          ...(periodId && { periodId }),
          ...(subPeriodId && { subPeriodId }),
          roomTypeId: availability.roomTypeId,
          quantity: availability.quantity,
          pricingType,
          ...(pricingDateId && { pricingDateId }),
        })),
      });
    }
    
    // Mettre à jour les entrées existantes
    for (const availability of toUpdate) {
      if (availability.dbId) {
        await tx.roomAvailability.update({
          where: { id: availability.dbId },
          data: {
            quantity: availability.quantity,
          },
        });
      }
    }
    
    return { 
      success: true, 
      ...(pricingDateId && { pricingDateId })
    };
  });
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