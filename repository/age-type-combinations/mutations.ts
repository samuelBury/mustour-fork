import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export interface CreateCombinationInput {
  name: string;
  hostingId: string;
  ageTypeSelections: {
    ageTypeId: string;
    count: number;
  }[];
  roomTypeIds: string[];
}

/**
 * Crée une nouvelle combinaison de types d'âge
 */
export const createCombination = async (data: CreateCombinationInput) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  const { name, hostingId, ageTypeSelections, roomTypeIds } = data;

  // Transaction pour garantir l'intégrité des données
  return db.$transaction(async (tx) => {
    // 1. Créer la combinaison principale
    const combination = await tx.ageTypeCombination.create({
      data: {
        name: name || "Nouvelle combinaison",
        hostingId,
        organizationId,
        isActive: true,
      },
    });

    // 2. Créer les associations avec les types d'âge
    for (const selection of ageTypeSelections) {
      await tx.ageTypeCombinationAgeType.create({
        data: {
          ageTypeCombinationId: combination.id,
          ageTypeId: selection.ageTypeId,
          count: selection.count,
        },
      });
    }

    // 3. Créer les associations avec les types de chambres
    for (const roomTypeId of roomTypeIds) {
      await tx.ageTypeCombinationRoomType.create({
        data: {
          ageTypeCombinationId: combination.id,
          roomTypeId,
        },
      });
    }

    // Récupérer la combinaison complète avec ses relations
    return tx.ageTypeCombination.findUnique({
      where: { id: combination.id },
      include: {
        ageTypes: {
          include: {
            ageType: true,
          },
        },
        roomTypes: {
          include: {
            roomType: true,
          },
        },
      },
    });
  });
};

/**
 * Met à jour une combinaison existante
 */
export const updateCombination = async (
  id: string,
  data: Partial<CreateCombinationInput>
) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  // Transaction pour garantir l'intégrité des données
  return db.$transaction(async (tx) => {
    // Vérifier que la combinaison existe et appartient à l'organisation
    const existingCombination = await tx.ageTypeCombination.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!existingCombination) {
      throw new Error("Combinaison non trouvée");
    }

    // 1. Mettre à jour les champs de base
    if (data.name) {
      await tx.ageTypeCombination.update({
        where: { id },
        data: { name: data.name },
      });
    }

    // 2. Mettre à jour les types d'âge si spécifiés
    if (data.ageTypeSelections) {
      // Supprimer les associations existantes
      await tx.ageTypeCombinationAgeType.deleteMany({
        where: {
          ageTypeCombinationId: id,
        },
      });

      // Créer les nouvelles associations
      for (const selection of data.ageTypeSelections) {
        await tx.ageTypeCombinationAgeType.create({
          data: {
            ageTypeCombinationId: id,
            ageTypeId: selection.ageTypeId,
            count: selection.count,
          },
        });
      }
    }

    // 3. Mettre à jour les types de chambres si spécifiés
    if (data.roomTypeIds) {
      // Supprimer les associations existantes
      await tx.ageTypeCombinationRoomType.deleteMany({
        where: {
          ageTypeCombinationId: id,
        },
      });

      // Créer les nouvelles associations
      for (const roomTypeId of data.roomTypeIds) {
        await tx.ageTypeCombinationRoomType.create({
          data: {
            ageTypeCombinationId: id,
            roomTypeId,
          },
        });
      }
    }

    // Récupérer la combinaison mise à jour
    return tx.ageTypeCombination.findUnique({
      where: { id },
      include: {
        ageTypes: {
          include: {
            ageType: true,
          },
        },
        roomTypes: {
          include: {
            roomType: true,
          },
        },
      },
    });
  });
};

/**
 * Supprime une combinaison
 */
export const deleteCombination = async (id: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;

  // Vérifier que la combinaison existe et appartient à l'organisation
  const existingCombination = await db.ageTypeCombination.findFirst({
    where: {
      id,
      organizationId,
    },
  });

  if (!existingCombination) {
    throw new Error("Combinaison non trouvée");
  }

  // Transaction pour garantir l'intégrité des données
  return db.$transaction(async (tx) => {
    // 1. Supprimer les associations avec les types d'âge
    await tx.ageTypeCombinationAgeType.deleteMany({
      where: {
        ageTypeCombinationId: id,
      },
    });

    // 2. Supprimer les associations avec les types de chambres
    await tx.ageTypeCombinationRoomType.deleteMany({
      where: {
        ageTypeCombinationId: id,
      },
    });

    // 3. Supprimer la combinaison elle-même
    return tx.ageTypeCombination.delete({
      where: { id },
    });
  });
};
