import { PrismaClient } from "@prisma/client";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { logger } from "@/utils/logger";

const TO_DELETE = "TO_DELETE";

/**
 * Vérifie si un fichier doit être supprimé
 */
export const isFileToDelete = (photoFile: File | string): boolean => {
  return typeof photoFile === "string" && photoFile === TO_DELETE;
};

/**
 * Vérifie si un fichier est à télécharger
 */
export const isFileToUpload = (photoFile: File | string): boolean => {
  return photoFile instanceof File;
};

/**
 * Récupère la table Prisma correspondant au type d'entité
 */
export const getEntityTable = (prisma: PrismaClient, entityType: string) => {
  const table = prisma[entityType.toLowerCase()];

  if (!table) {
    throw new Error(`Type d'entité invalide: ${entityType}`);
  }

  return table;
};

/**
 * Récupère la photo actuelle d'une entité
 */
export const getEntityPhoto = async (
  prisma: PrismaClient,
  entityType: string,
  entityId: string
): Promise<string | null> => {
  const table = getEntityTable(prisma, entityType);

  const entity = await table.findUnique({
    where: { id: entityId },
    select: { photo: true },
  });

  return entity?.photo || null;
};

/**
 * Met à jour le champ photo d'une entité
 */
export const updateEntityPhoto = async (
  prisma: PrismaClient,
  entityType: string,
  entityId: string,
  photoUrl: string | null
): Promise<void> => {
  const table = getEntityTable(prisma, entityType);

  await table.update({
    where: { id: entityId },
    data: { photo: photoUrl },
  });
};

/**
 * Supprime un fichier du stockage
 */
export const deleteFileFromStorage = async (
  storageService: FirebaseStorageService,
  fileUrl: string
): Promise<void> => {
  await storageService.deleteFile(fileUrl);
};

/**
 * Supprime une photo existante associée à une entité
 */
export const deletePhoto = async ({
  entityId,
  entityType,
  prisma,
}: {
  entityId: string;
  entityType: string;
  prisma: PrismaClient;
}): Promise<void> => {
  try {
    const photoUrl = await getEntityPhoto(prisma, entityType, entityId);

    if (photoUrl) {
      const storageService = new FirebaseStorageService();
      await deleteFileFromStorage(storageService, photoUrl);
      await updateEntityPhoto(prisma, entityType, entityId, null);
    }
  } catch (error) {
    logger({
      message: `Échec de la suppression de photo pour ${entityType} ${entityId}`,
      context: error,
    }).error();
    throw error;
  }
};

/**
 * Télécharge une nouvelle photo
 */
export const uploadPhoto = async ({
  photoFile,
  entityId,
  entityType,
  createdBy,
}: {
  photoFile: File;
  entityId: string;
  entityType: string;
  createdBy: string;
}): Promise<string> => {
  const storageService = new FirebaseStorageService();

  const result = await storageService.uploadFile(
    photoFile,
    {
      entityId,
      entityType,
      createdBy,
    },
    "photos"
  );

  return result.url;
};

/**
 * Supprime une photo existante et/ou télécharge une nouvelle photo
 */
export const deleteAndUploadPhoto = async ({
  photoFile,
  entityId,
  entityType,
  createdBy,
  prisma,
}: {
  photoFile: File | string;
  entityId: string;
  entityType: string;
  createdBy: string;
  prisma: PrismaClient;
}): Promise<string | undefined> => {
  // Cas 1: Demande de suppression sans remplacement
  if (isFileToDelete(photoFile)) {
    await deletePhoto({
      entityId,
      entityType,
      prisma,
    });
    return undefined;
  }

  // Cas 2: Pas un nouveau fichier à télécharger
  if (!isFileToUpload(photoFile)) {
    return undefined;
  }

  // Cas 3: Téléchargement d'un nouveau fichier
  try {
    // Supprimer l'ancienne photo si elle existe
    await deletePhoto({
      entityId,
      entityType,
      prisma,
    }).catch((error) => {
      logger({
        message: `Avertissement: échec de la suppression de l'ancienne photo`,
        context: error,
      }).warn();
    });

    // Télécharger la nouvelle photo
    const newPhotoUrl = await uploadPhoto({
      photoFile: photoFile as File,
      entityId,
      entityType,
      createdBy,
    });

    // Mettre à jour l'entité avec la nouvelle URL
    await updateEntityPhoto(prisma, entityType, entityId, newPhotoUrl);

    return newPhotoUrl;
  } catch (error) {
    logger({
      message: `Échec du téléchargement de photo pour ${entityType} ${entityId}`,
      context: error,
    }).error();
    throw error;
  }
};
