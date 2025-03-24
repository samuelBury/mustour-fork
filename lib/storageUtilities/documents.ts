import { PrismaClient } from "@prisma/client";
import { FirebaseStorageService } from "../storage/FirebaseStorageService";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";

// Fonction utilitaire pour uploader un document
// Fonction utilitaire pour uploader un document
export async function uploadDocument({
  file,
  entityId,
  entityType,
  createdBy,
}: {
  file: File;
  entityId: string;
  entityType: string;
  createdBy: string;
}) {
  const storageService = new FirebaseStorageService();

  try {
    const result = await storageService.uploadFile(
      file,
      {
        entityId,
        entityType,
        createdBy,
      },
      "documents"
    );

    if (!result) {
      return null;
    }

    // Créer l'entrée de document dans la base de données
    const document = await db.document.create({
      data: {
        fileName: file.name,
        fileUrl: result.url,
        fileSize: file.size,
        mimeType: file.type,
        entityType,
        [entityType]: {
          connect: { id: entityId },
        },
      },
    });

    return document;
  } catch (error) {
    logger({
      message: "Erreur lors de l'upload du document",
      context: error,
    }).error();
    return null;
  }
}

// Fonction utilitaire pour supprimer un document
export async function deleteDocument({
  documentId,
  prisma,
}: {
  documentId: string;
  prisma: PrismaClient;
}) {
  const storageService = new FirebaseStorageService();

  try {
    // Trouver le document à supprimer
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { fileUrl: true },
    });

    if (document && document.fileUrl) {
      // Supprimer le fichier du stockage
      await storageService.deleteFile(document.fileUrl);
    }

    // Supprimer l'entrée de la base de données
    await prisma.document.delete({
      where: { id: documentId },
    });
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression du document",
      context: error,
    }).error();
  }
}
