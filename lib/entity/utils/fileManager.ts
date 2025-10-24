import { PrismaClient, Document as PrismaDocument } from "@prisma/client";
import { db } from "@/lib/database/db";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import {
  EntityType,
  EntityDocumentParams,
  EntityPhotoParams,
} from "@/types/entity";
import { logger } from "@/utils/logger";
import { TO_DELETE } from "@/app/constants/client";
import { entityFactory } from "@/lib/entity/entityFactory";

/**
 * Generic file management utilities for all entity types
 * Handles photo and document upload/deletion
 */

/**
 * Delete existing photo and upload new one
 */
export async function deleteAndUploadPhoto({
  photoFile,
  entityId,
  entityType,
  createdBy,
  prisma,
}: EntityPhotoParams): Promise<string | undefined> {
  const storageService = new FirebaseStorageService();

  if (!(photoFile instanceof File)) {
    if (photoFile === TO_DELETE) {
      await deleteEntityPhoto({
        entityId,
        entityType,
        prisma,
      });
      return undefined;
    }
    return undefined;
  }

  try {
    // Delete existing photo if it exists
    if (prisma) {
      await deleteEntityPhoto({
        entityId,
        entityType,
        prisma,
      });
    }
  } catch (error) {
    logger({
      message: `Failed to delete photo for ${entityType}`,
      context: error,
    }).error();
  }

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
}

/**
 * Delete entity photo
 */
async function deleteEntityPhoto({
  entityId,
  entityType,
  prisma = db,
}: {
  entityId: string;
  entityType: EntityType;
  prisma?: PrismaClient;
}): Promise<void> {
  const storageService = new FirebaseStorageService();
  const factory = entityFactory.withTransaction(prisma || db);
  const model = factory.getModel(entityType);

  // Determine the correct field name based on entity type
  const photoFieldName = entityType === "company" || entityType === "supplier" ? "logo" : "photo";

  const entity = (await model.findUnique({
    where: { id: entityId },
  })) as { photo?: string | null; logo?: string | null } | null;

  if (entity) {
    // Get the photo/logo URL based on entity type
    const photoUrl = entityType === "company" || entityType === "supplier" ? entity.logo : entity.photo;

    // Delete file from storage if it exists
    if (photoUrl) {
      try {
        await storageService.deleteFile(photoUrl);
      } catch (error) {
        logger({
          message: `Failed to delete ${photoFieldName} file from storage: ${photoUrl}`,
          context: error,
        }).error();
      }
    }

    // Always update DB to set photo/logo to null (even if no file to delete)
    await model.update({
      where: { id: entityId },
      data: { [photoFieldName]: null },
    });
  }
}

/**
 * Delete and upload documents
 */
export async function deleteAndUploadDocuments({
  documentFiles,
  documentsToDelete,
  entityId,
  entityType,
  createdBy,
  prisma,
}: EntityDocumentParams): Promise<(PrismaDocument | string | null)[]> {
  // Delete documents marked for deletion
  if (prisma && documentsToDelete && documentsToDelete.length > 0) {
    try {
      const documentsToRemove = await prisma.document.findMany({
        where: {
          id: {
            in: documentsToDelete,
          },
        },
        select: {
          id: true,
          fileUrl: true,
        },
      });

      await Promise.all(
        documentsToRemove.map(async (doc) => {
          await deleteDocument({
            documentId: doc.id,
            prisma,
          });
        })
      );
    } catch (error) {
      logger({
        message: `Failed to delete documents for ${entityType}`,
        context: error,
      }).error();
    }
  }

  // Upload new documents
  const uploadedDocuments = await Promise.all(
    documentFiles.map(async (file) => {
      if (file instanceof File) {
        try {
          return await uploadDocument({
            file,
            entityId,
            entityType,
            createdBy,
            prisma,
          });
        } catch (error) {
          logger({
            message: `Failed to upload document for ${entityType}`,
            context: error,
          }).error();
          return null;
        }
      } else {
        // It's an existing URL, return as-is
        return file;
      }
    })
  );

  // Filter out null documents (upload failures)
  return uploadedDocuments.filter(Boolean);
}

/**
 * Delete a single document
 */
async function deleteDocument({
  documentId,
  prisma = db,
}: {
  documentId: string;
  prisma?: PrismaClient;
}): Promise<void> {
  const storageService = new FirebaseStorageService();

  await (prisma || db).$transaction(async (tx) => {
    const document = await tx.document.findUnique({
      where: { id: documentId },
      select: { fileUrl: true },
    });

    if (document?.fileUrl) {
      await storageService.deleteFile(document.fileUrl);
    }

    await tx.document.delete({
      where: { id: documentId },
    });
  });
}

/**
 * Upload a single document
 */
async function uploadDocument({
  file,
  entityId,
  entityType,
  createdBy,
  prisma,
}: {
  file: File;
  entityId: string;
  entityType: EntityType;
  createdBy: string;
  prisma: PrismaClient;
}): Promise<PrismaDocument | null> {
  const storageService = new FirebaseStorageService();
  let result: { url: string } | null = null;

  try {
    result = await storageService.uploadFile(
      file,
      {
        entityId,
        entityType,
        createdBy,
      },
      "documents"
    );
  } catch (error) {
    logger({
      message: `Failed to upload document for ${entityType}`,
      context: error,
    }).error();
    return null;
  }

  if (!result) {
    return null;
  }

  // Get the correct relation field based on entity type
  const factory = entityFactory.withTransaction(prisma);
  const relationField = factory.getDocumentRelationField(entityType);

  const document = await prisma.document.create({
    data: {
      fileName: file.name,
      fileUrl: result.url,
      fileSize: file.size,
      mimeType: file.type,
      entityType,
      [relationField]: entityId,
    },
  });

  return document;
}

/**
 * Delete all documents for an entity
 */
export async function deleteAllEntityDocuments(
  entityId: string,
  entityType: EntityType,
  prisma: PrismaClient = db
): Promise<number> {
  const factory = entityFactory.withTransaction(prisma);
  const relationField = factory.getDocumentRelationField(entityType);
  const storageService = new FirebaseStorageService();

  const documents = await prisma.document.findMany({
    where: { [relationField]: entityId },
    select: { id: true, fileUrl: true },
  });

  // Delete files from storage
  await Promise.all(
    documents.map(async (doc) => {
      try {
        await storageService.deleteFile(doc.fileUrl);
      } catch (error) {
        logger({
          message: `Failed to delete file from storage: ${doc.fileUrl}`,
          context: error,
        }).error();
      }
    })
  );

  // Delete records from database
  const result = await prisma.document.deleteMany({
    where: { [relationField]: entityId },
  });

  return result.count;
}

/**
 * Copy documents from one entity to another
 */
export async function copyEntityDocuments(
  sourceEntityId: string,
  targetEntityId: string,
  entityType: EntityType,
  prisma: PrismaClient = db
): Promise<number> {
  const factory = entityFactory.withTransaction(prisma);
  const relationField = factory.getDocumentRelationField(entityType);

  const sourceDocuments = await prisma.document.findMany({
    where: { [relationField]: sourceEntityId },
  });

  const newDocuments = sourceDocuments.map((doc) => ({
    fileName: doc.fileName,
    fileUrl: doc.fileUrl,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType,
    entityType: doc.entityType,
    [relationField]: targetEntityId,
  }));

  const result = await prisma.document.createMany({
    data: newDocuments,
  });

  return result.count;
}
