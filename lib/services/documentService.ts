import {
  deleteDocument,
  uploadDocument,
} from "@/lib/storageUtilities/documents";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { DocumentData, EntityType } from "@/types";

export const documentService = {
  async uploadDocuments(documents: DocumentData[], entityId: string, entityType: EntityType = "flight") {
    const user = await getCurrentUser();
    if (!user) return;

    await Promise.all(
      documents.map(async (doc) => {
        if (
          doc.url &&
          doc.url.startsWith("blob:") &&
          doc.file instanceof File
        ) {
          await uploadDocument({
            file: doc.file,
            entityId,
            entityType,
            createdBy: user.id,
          });
        }
      })
    );
  },

  async deleteDocuments(documentIds: string[], entityType: EntityType = "flight") {
    const documentsToRemove = await db.document.findMany({
      where: {
        id: { in: documentIds },
        entityType,
      },
      select: { id: true, fileUrl: true },
    });

    await Promise.all(
      documentsToRemove.map(async (doc) => {
        await deleteDocument({ documentId: doc.id, prisma: db });
      })
    );
  },
};
