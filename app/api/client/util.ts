import { TO_DELETE } from "@/app/constants/client";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import {
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddress,
} from "@/types/client";
import { logger } from "@/utils/logger";
import { PrismaClient } from "@prisma/client";

export const formDataToObject = async (
  request: Request
): Promise<
  ClientFormData & { secondaryAddressesToDelete: string[] } & {
    linkedClients: LinkedClientFormData[];
    secondaryAddresses: SecondaryAddress[];
  } & {
    photoFile: File | null;
    documentFiles: (File | string)[];
    documentsToDelete: string[];
  }
> => {
  const input = await request.formData();
  const documents = input.getAll("documents");
  const documentsToDelete = JSON.parse(
    input.get("documentsToDelete")?.toString() || "[]"
  );

  // Récupérer tous les fichiers des clients liés
  const linkedClientsData = JSON.parse(
    input.get("linkedClients")?.toString() || "[]"
  );
  const linkedClientsFiles = input.getAll("linkedClientsFiles");

  // Associer les fichiers aux clients liés
  const linkedClients = linkedClientsData.map(
    (client: LinkedClientFormData) => {
      // Récupérer la photo spécifique à ce client
      const clientPhoto = input.get(`linkedClientPhoto_${client.id}`);
      const clientFiles = client.documents?.map((doc) => {
        if (doc.url.startsWith("blob:")) {
          const file = linkedClientsFiles.find(
            (f: File) => f.name === doc.name && f.size === doc.size
          );
          if (file) {
            return {
              ...doc,
              file,
            };
          }
        }
        return doc;
      });

      return {
        ...client,
        documents: clientFiles || [],
        photo: clientPhoto instanceof File ? clientPhoto : client.photo,
      };
    }
  );

  return {
    firstName: input.get("firstName")?.toString() || "",
    lastName: input.get("lastName")?.toString() || "",
    civility: input.get("civility")?.toString() || "",
    birthDate: input.get("birthDate")?.toString(),
    birthPlace: input.get("birthPlace")?.toString() || "",
    nationality: input.get("nationality")?.toString() || "",
    profession: input.get("profession")?.toString() || "",
    rating: Number(input.get("rating")?.toString() || "0"),
    address: input.get("address")?.toString() || "",
    postalCode: input.get("postalCode")?.toString() || "",
    city: input.get("city")?.toString() || "",
    country: input.get("country")?.toString() || "",
    info: input.get("info")?.toString() || "",
    phone: input.get("phone")?.toString() || "",
    homePhone: input.get("homePhone")?.toString() || "",
    officePhone: input.get("officePhone")?.toString() || "",
    email: input.get("email")?.toString() || "",
    linkedClients,
    secondaryAddresses: JSON.parse(
      input.get("secondaryAddresses")?.toString() || "[]"
    ),
    secondaryAddressesToDelete: JSON.parse(
      input.get("secondaryAddressesToDelete")?.toString() || "[]"
    ),
    photoFile: input.get("photo") as File | null,
    documentFiles: documents as (File | string)[],
    documentsToDelete,
  };
};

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
  prisma?: PrismaClient;
}) => {
  const storageService = new FirebaseStorageService();

  if (!(photoFile instanceof File)) {
    if (photoFile === TO_DELETE) {
      await deletePhoto({
        clientId: entityId,
        prisma,
      });

      return undefined;
    }
    return undefined;
  }

  try {
    if (prisma) {
      await deletePhoto({
        clientId: entityId,
        prisma,
      });
    }
  } catch (error) {
    logger({
      message: "Failed to delete photo",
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
};

const deletePhoto = async ({
  clientId,
  prisma,
}: {
  clientId: string;
  prisma?: PrismaClient;
}) => {
  const storageService = new FirebaseStorageService();
  const { photo } = await prisma.client.findUnique({
    where: { id: clientId },
    select: { photo: true },
  });

  if (photo) {
    await storageService.deleteFile(photo);
    await prisma.client.update({
      where: { id: clientId },
      data: { photo: null },
    });
  }
};

export const deleteAndUploadDocuments = async ({
  documentFiles,
  documentsToDelete,
  entityId,
  entityType,
  createdBy,
  prisma,
}: {
  documentFiles: (File | string)[];
  documentsToDelete?: string[];
  entityId: string;
  entityType: string;
  createdBy: string;
  prisma: PrismaClient;
}) => {
  // Supprimer les documents marqués pour suppression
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
        message: "Failed to delete documents",
        context: error,
      }).error();
    }
  }

  // Uploader les nouveaux documents
  const uploadedDocuments = await Promise.all(
    documentFiles.map(async (file) => {
      if (file instanceof File) {
        try {
          return uploadDocument({
            file,
            entityId,
            entityType,
            createdBy,
            prisma,
          });
        } catch (error) {
          logger({
            message: "Failed to upload document",
            context: error,
          }).error();
          return null;
        }
      } else {
        // C'est une URL existante, on la retourne telle quelle
        return file;
      }
    })
  );

  console.log("prisma", {
    documentsToDelete,
    entityId,
    entityType,
    createdBy,
    documentFiles,
  });
  // Filtrer les documents null (en cas d'erreur d'upload)
  return uploadedDocuments.filter(Boolean);
};

const deleteDocument = async ({
  documentId,
  prisma,
}: {
  documentId: string;
  prisma?: PrismaClient;
}) => {
  const storageService = new FirebaseStorageService();
  await prisma.$transaction(async (tx) => {
    const { fileUrl } = await tx.document.findUnique({
      where: { id: documentId },
      select: { fileUrl: true },
    });

    if (fileUrl) {
      await storageService.deleteFile(fileUrl);
    }
    await tx.document.delete({
      where: { id: documentId },
    });
  });
};

const uploadDocument = async ({
  file,
  entityId,
  entityType,
  createdBy,
  prisma,
}: {
  file: File;
  entityId: string;
  entityType: string;
  createdBy: string;
  prisma: PrismaClient;
}) => {
  const storageService = new FirebaseStorageService();
  let result: { url: string };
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
      message: "Failed to upload document",
      context: error,
    }).error();
  }

  if (!result) {
    return null;
  }

  const document = await prisma.document.create({
    data: {
      fileName: file.name,
      fileUrl: result.url,
      fileSize: file.size,
      mimeType: file.type,
      entityType,
      client: {
        connect: { id: entityId },
      },
    },
  });

  return document;
};
