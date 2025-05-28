// FirebaseStorageService.ts

import { logger } from "@/utils/logger";
import { StorageService } from "./StorageService"; // Assurez-vous que l'interface est bien exportée depuis ce fichier ou définie ici.
import {
  uploadFile as firebaseUploadFile,
  deleteFile as firebaseDeleteFile,
  getFileURL,
  deleteFile,
} from "@/utils/firebaseStorage";

export class FirebaseStorageService implements StorageService {
  /**
   * Upload d'un fichier sur Firebase Storage.
   * Génère un nouveau nom de fichier basé sur l'entité, un timestamp et le nom original.
   */
  async uploadFile(
    file: File,
    options: { entityId: string; entityType: string; createdBy: string },
    folder: string = "uploads"
  ): Promise<{ url: string; size: number; newFileName: string }> {
    try {
      // Génération d'un nom de fichier unique
      const timestamp = Date.now();
      const newFileName = `${options.entityType}-${options.entityId}-${timestamp}-${file.name}`;
      // Définition du chemin complet dans le bucket
      const path = `${folder}/${options.entityType}/${options.entityId}/${newFileName}`;

      // Upload du fichier en utilisant l'utilitaire Firebase
      const url = await firebaseUploadFile(file, path);

      return {
        url,
        size: file.size,
        newFileName: path, // On retourne le chemin complet pour faciliter la suppression ultérieure
      };
    } catch (error) {
      logger({
        message: `Failed to upload file ${file.name} to data storage`,
        context: error,
      }).error();
      return {
        url: "",
        size: 0,
        newFileName: "",
      };
    }
  }

  /**
   * Suppression d'un fichier dans Firebase Storage.
   * Le paramètre fileName correspond ici au chemin complet du fichier dans le bucket.
   */
  async deleteFile(fileName: string): Promise<void> {
    try {
      await firebaseDeleteFile(fileName);
    } catch (error) {
      logger({
        message: `Failed to delete file ${fileName} from data storage`,
        context: error,
      }).error();
    }
  }

  async getFileURL(fileName: string): Promise<string> {
    return await getFileURL(fileName);
  }
}
