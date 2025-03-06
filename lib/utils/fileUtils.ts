import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { logger } from "@/utils/logger";

/**
 * Utilitaire pour gérer les fichiers
 */
export const fileUtils = {
  /**
   * Télécharge un fichier vers Firebase Storage
   */
  async uploadFile(
    file: File,
    metadata: {
      entityId: string;
      entityType: string;
      createdBy: string;
      [key: string]: any;
    },
    folder: string = "uploads"
  ): Promise<string> {
    try {
      console.log(
        `Début de l'upload du fichier ${file.name} (${file.size} bytes) vers ${folder}`
      );

      // Vérifier que le fichier est valide
      if (!file || !(file instanceof File)) {
        throw new Error("Fichier invalide");
      }

      // Vérifier que le fichier a une taille
      if (file.size === 0) {
        throw new Error("Fichier vide");
      }

      const storageService = new FirebaseStorageService();
      console.log(`Service de stockage initialisé, début de l'upload...`);

      const result = await storageService.uploadFile(file, metadata, folder);
      console.log(`Fichier uploadé avec succès: ${result.url}`);

      return result.url;
    } catch (error) {
      console.error(`Erreur lors de l'upload du fichier ${file.name}:`, error);
      logger({
        message: `Erreur lors du téléchargement du fichier ${file.name}`,
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Supprime un fichier de Firebase Storage
   */
  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const storageService = new FirebaseStorageService();
      await storageService.deleteFile(fileUrl);
    } catch (error) {
      logger({
        message: "Erreur lors de la suppression du fichier",
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Supprime plusieurs fichiers de Firebase Storage
   */
  async deleteMultipleFiles(
    fileUrls: string[]
  ): Promise<{ success: string[]; failed: string[] }> {
    const storageService = new FirebaseStorageService();
    const results = {
      success: [] as string[],
      failed: [] as string[],
    };

    await Promise.all(
      fileUrls.filter(Boolean).map(async (url) => {
        try {
          await storageService.deleteFile(url);
          results.success.push(url);
        } catch (error) {
          logger({
            message: `Erreur lors de la suppression du fichier ${url}`,
            context: error,
          }).error();
          results.failed.push(url);
        }
      })
    );

    return results;
  },

  /**
   * Remplace un fichier par un nouveau
   */
  async replaceFile(
    oldFileUrl: string | null,
    newFile: File,
    metadata: {
      entityId: string;
      entityType: string;
      createdBy: string;
      [key: string]: any;
    },
    folder: string = "uploads"
  ): Promise<string> {
    try {
      // Uploader le nouveau fichier d'abord
      const newFileUrl = await this.uploadFile(newFile, metadata, folder);

      // Supprimer l'ancien fichier si nécessaire
      if (oldFileUrl) {
        try {
          await this.deleteFile(oldFileUrl);
        } catch (error) {
          logger({
            message: `Erreur lors de la suppression de l'ancien fichier ${oldFileUrl}`,
            context: error,
          }).error();
          // On continue même si la suppression échoue
        }
      }

      return newFileUrl;
    } catch (error) {
      logger({
        message: "Erreur lors du remplacement du fichier",
        context: error,
      }).error();
      throw error;
    }
  },

  /**
   * Valide un fichier (taille, type)
   */
  validateFile(
    file: File,
    options: {
      maxSize?: number;
      allowedTypes?: string[];
    } = {}
  ): { isValid: boolean; error?: string } {
    const { maxSize = 5 * 1024 * 1024, allowedTypes = [] } = options;

    // Vérifier la taille du fichier
    if (maxSize && file.size > maxSize) {
      return {
        isValid: false,
        error: `La taille du fichier dépasse la limite autorisée (${Math.round(
          maxSize / 1024 / 1024
        )}MB)`,
      };
    }

    // Vérifier le type MIME
    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `Type de fichier non autorisé. Types autorisés: ${allowedTypes.join(
          ", "
        )}`,
      };
    }

    return { isValid: true };
  },
};
