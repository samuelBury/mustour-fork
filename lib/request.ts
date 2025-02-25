import { ClientFormData, LinkedClientFormData } from "@/types/client";
import { PrismaClient, SecondaryAddress } from "@prisma/client";

import { db } from "@/lib/database/db";
import { generateClientReference, ReferenceValues } from "./reference";
import { validateSession } from "./lucia";
import { SecondaryAddress as SecondaryAddressTyped } from "@/types/client";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { deleteAndUploadDocuments } from "@/app/api/client/util";
import { isEmpty } from "@/utils/checker";
import { logger } from "@/utils/logger";

export const checkClientExists = (client: ClientFormData) => {
  return db.client.findFirst({
    cursor: {
      firstName_lastName_address_postalCode_city_country: {
        firstName: client.firstName,
        lastName: client.lastName,
        address: client.address,
        postalCode: client.postalCode,
        city: client.city,
        country: client.country,
      },
    },
  });
};

export const addLinkedClient = async ({
  linkedClient,
  mainClientStartNumber,
}: {
  linkedClient: LinkedClientFormData;
  mainClientStartNumber: number;
}) => {
  const { user } = await validateSession();
  if (!user) {
    throw new Error("User not found");
  }
  const storageService = new FirebaseStorageService();

  // Upload de la photo si elle existe
  let photoUrl: string | undefined;
  if (linkedClient.photo instanceof File) {
    try {
      const result = await storageService.uploadFile(
        linkedClient.photo,
        {
          entityId: linkedClient.id,
          entityType: "client",
          createdBy: user.id,
        },
        "photos"
      );
      photoUrl = result.url;
    } catch (error) {
      logger({
        message: "Failed to upload linked client photo",
        context: error,
      }).error();
    }
  }

  const linkedClientReference = await generateClientReference({
    organizationId: user.organizationId,
    isMainClient: false,
    mainClientStartNumber: mainClientStartNumber,
  });

  const { isActive } = linkedClient;

  let mainClientReference: ReferenceValues | undefined;
  if (!isActive) {
    mainClientReference = await generateClientReference({
      organizationId: user.organizationId,
      isMainClient: true,
      mainClientStartNumber: mainClientStartNumber,
    });
  }

  const client = await db.client.upsert({
    where: {
      firstName_lastName_address_postalCode_city_country: {
        firstName: linkedClient.firstName,
        lastName: linkedClient.lastName,
        address: linkedClient.address,
        postalCode: linkedClient.postalCode,
        city: linkedClient.city,
        country: linkedClient.country,
      },
    },
    update: {
      firstName: linkedClient.firstName,
      lastName: linkedClient.lastName,
      civility: linkedClient.civility,
      birthDate: linkedClient.birthDate
        ? new Date(linkedClient.birthDate)
        : undefined,
      familyNumber: mainClientReference?.familyNumber,
      startNumber: mainClientReference?.startNumber,
      birthPlace: linkedClient.birthPlace,
      nationality: linkedClient.nationality,
      profession: linkedClient.profession,
      address: linkedClient.address,
      postalCode: linkedClient.postalCode,
      city: linkedClient.city,
      country: linkedClient.country,
      phone: linkedClient.phone,
      homePhone: linkedClient.homePhone,
      officePhone: linkedClient.officePhone,
      email: linkedClient.email,
      ...(photoUrl && { photo: photoUrl }),
    },
    create: {
      reference: `CLI${Date.now()}`,
      organization: {
        connect: { id: user.organizationId },
      },
      prefix: linkedClientReference.prefix,
      startNumber: linkedClientReference.startNumber,
      familyNumber: linkedClientReference.familyNumber,
      fetishNumber: linkedClientReference.fetishNumber,
      year: linkedClientReference.year,
      firstName: linkedClient.firstName,
      lastName: linkedClient.lastName,
      civility: linkedClient.civility,
      birthDate: linkedClient.birthDate
        ? new Date(linkedClient.birthDate)
        : undefined,
      birthPlace: linkedClient.birthPlace,
      nationality: linkedClient.nationality,
      profession: linkedClient.profession,
      rating: linkedClient.rating || 0,
      address: linkedClient.address,
      postalCode: linkedClient.postalCode,
      city: linkedClient.city,
      country: linkedClient.country,
      phone: linkedClient.phone,
      homePhone: linkedClient.homePhone,
      officePhone: linkedClient.officePhone,
      email: linkedClient.email,
      ...(photoUrl && { photo: photoUrl }),
    },
  });

  if (!isEmpty(linkedClient.documents)) {
    const documentFiles = linkedClient.documents.map((doc) => {
      if (doc.file instanceof File) {
        return doc.file;
      }
      return doc.url;
    });

    await deleteAndUploadDocuments({
      documentFiles,
      entityId: client.id,
      entityType: "client",
      createdBy: user.id,
      prisma: db,
    });
  }

  return client;
};

export async function validateOrganizationAccess(
  userId: string,
  clientId: string
) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { organizationId: true },
  });

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { organizationId: true },
  });

  return client?.organizationId === user?.organizationId;
}

export async function createMainClient({
  input,
  organizationId,
  mainClientReference,
  prisma,
}: {
  input: ClientFormData;
  organizationId: string;
  mainClientReference: ReferenceValues;
  prisma: PrismaClient;
}) {
  return await prisma.client.create({
    data: {
      ...mainClientReference,
      reference: `CLI${Date.now()}`,
      firstName: input.firstName,
      lastName: input.lastName,
      civility: input.civility,
      birthDate: input.birthDate ? new Date(input.birthDate) : undefined,
      birthPlace: input.birthPlace,
      nationality: input.nationality,
      profession: input.profession,
      rating: input.rating,
      photo: input.photo as string | undefined,
      address: input.address,
      postalCode: input.postalCode,
      city: input.city,
      country: input.country,
      phone: input.phone,
      email: input.email,
      organizationId,
    },
  });
}

export async function createSecondaryAddresses({
  clientId,
  addresses,
  prisma,
}) {
  if (addresses.length === 0) return;

  return await prisma.secondaryAddress.createMany({
    data: addresses.map((addr: SecondaryAddress) => ({
      clientId,
      address: addr.address,
      postalCode: addr.postalCode,
      city: addr.city,
      country: addr.country,
      email: addr.email,
      phone: addr.phone,
      fax: addr.fax,
    })),
  });
}

export async function createPayerLinks({
  payerId,
  linkedClientsResults,
  linkedClients,
  prisma,
}) {
  if (linkedClients.length === 0) return;

  return await prisma.payerLink.createMany({
    data: linkedClientsResults.map((linkedClient, index) => ({
      payerId,
      clientId: linkedClient.id,
      relationship: linkedClients[index].relationship,
      isActive: true,
      startDate: new Date(),
    })),
  });
}

export async function processLinkedClients({
  linkedClients,
  mainClientStartNumber,
  documentsToDelete,
  prisma,
}: {
  linkedClients: LinkedClientFormData[];
  mainClientStartNumber: number;
  documentsToDelete?: string[];
  prisma?: PrismaClient;
}) {
  // Si des documents sont à supprimer, les supprimer d'abord
  if (documentsToDelete?.length && prisma) {
    const storageService = new FirebaseStorageService();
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
          // Supprimer le fichier du storage
          await storageService.deleteFile(doc.fileUrl);
          // Supprimer l'entrée de la base de données
          await prisma.document.delete({
            where: { id: doc.id },
          });
        })
      );
    } catch (error) {
      logger({
        message: "Error deleting linked client documents",
        context: error,
      }).error();
    }
  }

  // Traiter les clients liés
  return await Promise.all(
    linkedClients.map(async (linkedClient: LinkedClientFormData) => {
      return await addLinkedClient({
        linkedClient,
        mainClientStartNumber,
      });
    })
  );
}

export async function upsertSecondaryAddresses({
  clientId,
  addresses,
  prisma,
}) {
  if (addresses.length === 0) return;

  return await Promise.all(
    addresses.map((addr: SecondaryAddressTyped) => {
      if (addr.dbId) {
        return prisma.secondaryAddress.update({
          where: { id: addr.dbId },
          data: {
            address: addr.address,
            postalCode: addr.postalCode,
            city: addr.city,
            country: addr.country,
            email: addr.email,
            phone: addr.phone,
            fax: addr.fax,
            officePhone: addr.officePhone,
          },
        });
      } else {
        return prisma.secondaryAddress.create({
          data: {
            clientId,
            address: addr.address,
            postalCode: addr.postalCode,
            city: addr.city,
            country: addr.country,
            email: addr.email,
            phone: addr.phone,
            fax: addr.fax,
            officePhone: addr.officePhone,
          },
        });
      }
    })
  );
}

export async function upsertPayerLinks({
  payerId,
  linkedClientsResults,
  linkedClients,
  prisma,
}) {
  if (linkedClients.length === 0) return;

  return await Promise.all(
    linkedClientsResults.map((linkedClient, index) =>
      prisma.payerLink.upsert({
        where: {
          payerId_clientId: {
            payerId,
            clientId: linkedClient.id,
          },
        },
        create: {
          payerId,
          clientId: linkedClient.id,
          relationship: linkedClients[index].relationship,
          isActive: linkedClients[index].isActive ?? true,
          startDate: new Date(),
        },
        update: {
          relationship: linkedClients[index].relationship,
          isActive: linkedClients[index].isActive ?? true,
        },
      })
    )
  );
}
