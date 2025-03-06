import { PrismaClient } from "@prisma/client";
import { logger } from "@/utils/logger";
import { fileUtils } from "./fileUtils";

/**
 * Utilitaire pour gérer les photos des entités
 */
export const photoUtils = {
  /**
   * Télécharge une photo principale et met à jour l'entité
   */
  async uploadMainPhoto(
    prisma: PrismaClient,
    file: File,
    entityId: string,
    userId: string,
    options: {
      entityType: string;
      field?: string;
      folder?: string;
      modelName?: string;
    }
  ): Promise<string> {
    const {
      entityType,
      field = "photo",
      folder = "photos",
      modelName,
    } = options;

    try {
      // Valider le fichier
      const validation = fileUtils.validateFile(file, {
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ["image/jpeg", "image/png", "image/webp"],
      });

      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Uploader le fichier
      const fileUrl = await fileUtils.uploadFile(
        file,
        {
          entityId,
          entityType,
          createdBy: userId,
          field,
        },
        folder
      );

      // Mettre à jour l'entité
      if (modelName && (prisma as any)[modelName]) {
        await (prisma as any)[modelName].update({
          where: { id: entityId },
          data: { [field]: fileUrl },
        });
      }

      return fileUrl;
    } catch (error) {
      logger({
        message: `Erreur lors du téléchargement de la photo ${field}`,
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Remplace une photo principale
   */
  async replaceMainPhoto(
    prisma: PrismaClient,
    file: File,
    entityId: string,
    userId: string,
    options: {
      entityType: string;
      field?: string;
      folder?: string;
      modelName?: string;
    }
  ): Promise<string> {
    const {
      entityType,
      field = "photo",
      folder = "photos",
      modelName,
    } = options;

    try {
      // Valider le fichier
      const validation = fileUtils.validateFile(file, {
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ["image/jpeg", "image/png", "image/webp"],
      });

      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Récupérer l'URL de la photo existante
      let oldPhotoUrl: string | null = null;

      if (modelName && (prisma as any)[modelName]) {
        const entity = await (prisma as any)[modelName].findUnique({
          where: { id: entityId },
          select: { [field]: true },
        });

        oldPhotoUrl = entity?.[field] || null;
      }

      // Remplacer le fichier
      const fileUrl = await fileUtils.replaceFile(
        oldPhotoUrl,
        file,
        {
          entityId,
          entityType,
          createdBy: userId,
          field,
        },
        folder
      );

      // Mettre à jour l'entité
      if (modelName && (prisma as any)[modelName]) {
        await (prisma as any)[modelName].update({
          where: { id: entityId },
          data: { [field]: fileUrl },
        });
      }

      return fileUrl;
    } catch (error) {
      logger({
        message: `Erreur lors du remplacement de la photo ${field}`,
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Supprime une photo principale
   */
  async deleteMainPhoto(
    prisma: PrismaClient,
    entityId: string,
    options: {
      field?: string;
      modelName?: string;
    }
  ): Promise<void> {
    const { field = "photo", modelName } = options;

    try {
      // Récupérer l'URL de la photo existante
      let photoUrl: string | null = null;

      if (modelName && (prisma as any)[modelName]) {
        const entity = await (prisma as any)[modelName].findUnique({
          where: { id: entityId },
          select: { [field]: true },
        });

        photoUrl = entity?.[field] || null;
      }

      if (photoUrl) {
        // Supprimer le fichier
        await fileUtils.deleteFile(photoUrl);

        // Mettre à jour l'entité
        if (modelName && (prisma as any)[modelName]) {
          await (prisma as any)[modelName].update({
            where: { id: entityId },
            data: { [field]: null },
          });
        }
      }
    } catch (error) {
      logger({
        message: `Erreur lors de la suppression de la photo ${field}`,
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Télécharge une photo additionnelle et l'associe à l'entité
   */
  async uploadAdditionalPhoto(
    prisma: PrismaClient,
    file: File,
    entityId: string,
    userId: string,
    options: {
      entityType: string;
      folder?: string;
      description?: string;
      relationField?: string;
      photoModel?: string;
    }
  ): Promise<string> {
    const {
      entityType,
      folder = "photos",
      description = "",
      relationField = "roomTypeId",
      photoModel = "roomPhoto",
    } = options;

    try {
      console.log(
        `Début de l'upload d'une photo additionnelle pour ${entityType} ${entityId}`
      );

      // Valider le fichier
      const validation = fileUtils.validateFile(file, {
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ["image/jpeg", "image/png", "image/webp"],
      });

      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Uploader le fichier
      console.log(`Uploading file: ${file.name}, size: ${file.size} bytes`);
      const fileUrl = await fileUtils.uploadFile(
        file,
        {
          entityId,
          entityType,
          createdBy: userId,
          description,
        },
        folder
      );
      console.log(`Fichier uploadé avec succès: ${fileUrl}`);

      // Créer l'enregistrement de la photo
      if ((prisma as any)[photoModel]) {
        console.log(`Création de l'enregistrement dans ${photoModel}`);
        await (prisma as any)[photoModel].create({
          data: {
            fileUrl,
            description,
            [relationField]: entityId,
          },
        });
        console.log(`Enregistrement créé avec succès`);
      } else {
        console.warn(`Modèle ${photoModel} non trouvé dans Prisma`);
      }

      return fileUrl;
    } catch (error) {
      logger({
        message: "Erreur lors du téléchargement d'une photo additionnelle",
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Supprime une photo additionnelle
   */
  async deleteAdditionalPhoto(
    prisma: PrismaClient,
    photoId: string,
    options: {
      photoModel?: string;
    }
  ): Promise<void> {
    const { photoModel = "roomPhoto" } = options;

    try {
      // Récupérer la photo
      if ((prisma as any)[photoModel]) {
        const photo = await (prisma as any)[photoModel].findUnique({
          where: { id: photoId },
          select: { id: true, fileUrl: true },
        });

        if (photo?.fileUrl) {
          // Supprimer le fichier
          await fileUtils.deleteFile(photo.fileUrl);

          // Supprimer l'enregistrement
          await (prisma as any)[photoModel].delete({
            where: { id: photoId },
          });
        }
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression de la photo",
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Supprime toutes les photos additionnelles d'une entité
   */
  async deleteAllAdditionalPhotos(
    prisma: PrismaClient,
    entityId: string,
    options: {
      photoModel?: string;
      relationField?: string;
    }
  ): Promise<void> {
    const { photoModel = "roomPhoto", relationField = "roomTypeId" } = options;

    try {
      // Récupérer toutes les photos
      if ((prisma as any)[photoModel]) {
        const photos = await (prisma as any)[photoModel].findMany({
          where: { [relationField]: entityId },
          select: { id: true, fileUrl: true },
        });

        if (photos.length > 0) {
          // Supprimer les fichiers
          const fileUrls = photos.map((photo) => photo.fileUrl).filter(Boolean);
          await fileUtils.deleteMultipleFiles(fileUrls);

          // Supprimer les enregistrements
          await (prisma as any)[photoModel].deleteMany({
            where: { [relationField]: entityId },
          });
        }
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression des photos",
        context: error,
      }).error();
      throw error;
    }
  },
};
