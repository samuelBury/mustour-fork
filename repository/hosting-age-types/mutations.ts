import { db } from "@/lib/database/db";

export interface HostingAgeTypeInput {
  ageTypeId: string;
  order: number;
  isActive?: boolean;
  maxAgeDeltaInMonths?: number | null;
}

export const createHostingAgeType = async (
  hostingId: string,
  data: HostingAgeTypeInput
) => {
  return db.hostingAgeType.create({
    data: {
      hostingId,
      ageTypeId: data.ageTypeId,
      order: data.order,
      isActive: data.isActive ?? true,
      maxAgeDeltaInMonths: data.maxAgeDeltaInMonths,
    },
  });
};

export const updateHostingAgeType = async (
  id: string,
  data: Partial<HostingAgeTypeInput>
) => {
  return db.hostingAgeType.update({
    where: { id },
    data,
  });
};

export const deleteHostingAgeType = async (id: string) => {
  return db.hostingAgeType.delete({
    where: { id },
  });
};

export const deleteHostingAgeTypes = async (hostingId: string) => {
  return db.hostingAgeType.deleteMany({
    where: { hostingId },
  });
};

export const updateHostingAgeTypes = async (
  hostingId: string,
  ageTypes: HostingAgeTypeInput[]
) => {
  // Transaction pour s'assurer que toutes les opérations réussissent ou échouent ensemble
  return db.$transaction(async (tx) => {
    // Supprimer toutes les associations existantes
    await tx.hostingAgeType.deleteMany({
      where: { hostingId },
    });

    // Créer les nouvelles associations
    const createPromises = ageTypes.map((ageType, index) =>
      tx.hostingAgeType.create({
        data: {
          hostingId,
          ageTypeId: ageType.ageTypeId,
          order: ageType.order !== undefined ? ageType.order : index,
          isActive: ageType.isActive ?? true,
          maxAgeDeltaInMonths: ageType.maxAgeDeltaInMonths,
        },
      })
    );

    return Promise.all(createPromises);
  });
};
