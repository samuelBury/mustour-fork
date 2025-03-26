import {
  deleteDocument,
  uploadDocument,
} from "@/lib/storageUtilities/documents";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export const documentService = {
  async uploadDocuments(documents: any[], entityId: string) {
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
            entityType: "flight",
            createdBy: user.id,
          });
        }
      })
    );
  },

  async deleteDocuments(documentIds: string[]) {
    const documentsToRemove = await db.document.findMany({
      where: {
        id: { in: documentIds },
        entityType: "flight",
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
