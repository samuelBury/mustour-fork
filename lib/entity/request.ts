import { PrismaClient, Client, Prisma } from "@prisma/client";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { entityFactory } from "@/lib/entity/entityFactory";
import { generateEntityReference } from "./reference";
import {
  deleteAndUploadDocuments,
  deleteAndUploadPhoto,
} from "./utils/fileManager";
import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import { logger } from "@/utils/logger";
import { isEmpty } from "@/utils/checker";
import { TO_DELETE } from "@/app/constants/client";
import {
  EntityType,
  EntityFormData,
  LinkedEntityFormData,
  EntityReferenceValues,
  LinkedEntityResult,
} from "@/types/entity";
import { SecondaryAddress as SecondaryAddressTyped } from "@/types/client";

interface ClientData extends EntityFormData {
  firstName: string;
  lastName: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
}

/**
 * Check if an entity already exists based on unique fields
 */
export async function checkEntityExists(
  entityType: EntityType,
  data: EntityFormData,
  excludeId?: string
): Promise<boolean> {
  if (entityType === "client") {
    const clientData = data as ClientData;
    const whereClause = {
      firstName: clientData.firstName,
      lastName: clientData.lastName,
      address: clientData.address,
      postalCode: clientData.postalCode,
      city: clientData.city,
      country: clientData.country,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };

    const existing = await db.client.findFirst({ where: whereClause });
    return !!existing;
  }

  return false;
}

/**
 * Validate organization access for an entity
 */
export async function validateEntityAccess(
  entityType: EntityType,
  userId: string,
  entityId: string
): Promise<boolean> {
  const factory = entityFactory;
  const model = factory.getModel(entityType);

  const entity = (await model.findUnique({
    where: { id: entityId },
  })) as { organizationId?: string } | null;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { organizationId: true },
  });

  return entity?.organizationId === user?.organizationId;
}

/**
 * Create main entity with reference values
 */
export async function createMainEntity({
  entityType,
  input,
  organizationId,
  mainEntityReference,
  prisma,
}: {
  entityType: EntityType;
  input: EntityFormData;
  organizationId: string;
  mainEntityReference: EntityReferenceValues;
  prisma: PrismaClient;
}): Promise<Client> {
  if (entityType === "client") {
    const clientData = input as ClientData;
    return await prisma.client.create({
      data: {
        ...mainEntityReference,
        reference: `CLI${Date.now()}`,
        firstName: clientData.firstName,
        lastName: clientData.lastName,
        civility: clientData.civility || "",
        birthDate: clientData.birthDate
          ? new Date(clientData.birthDate)
          : undefined,
        birthPlace: clientData.birthPlace || "",
        nationality: clientData.nationality || "",
        profession: clientData.profession || "",
        rating: clientData.rating || 0,
        photo: clientData.photo as string | undefined,
        address: clientData.address,
        postalCode: clientData.postalCode,
        city: clientData.city,
        country: clientData.country,
        phone: clientData.phone || "",
        homePhone: clientData.homePhone || "",
        officePhone: clientData.officePhone || "",
        email: clientData.email || "",
        info: clientData.info || "",
        organizationId,
      },
    });
  }

  throw new Error(`Create main entity not implemented for type: ${entityType}`);
}

/**
 * Process linked entities
 */
export async function processLinkedEntities({
  entityType,
  linkedEntities,
  mainEntityStartNumber,
  documentsToDelete,
  prisma,
}: {
  entityType: EntityType;
  linkedEntities: LinkedEntityFormData[];
  mainEntityStartNumber: number;
  documentsToDelete?: string[];
  prisma?: PrismaClient;
}): Promise<LinkedEntityResult[]> {
  // Delete documents if needed
  if (documentsToDelete?.length && prisma) {
    const storageService = new FirebaseStorageService();
    try {
      const documentsToRemove = await prisma.document.findMany({
        where: { id: { in: documentsToDelete } },
        select: { id: true, fileUrl: true },
      });

      await Promise.all(
        documentsToRemove.map(async (doc) => {
          await storageService.deleteFile(doc.fileUrl);
          await prisma.document.delete({ where: { id: doc.id } });
        })
      );
    } catch (error) {
      logger({
        message: "Error deleting linked entity documents",
        context: error,
      }).error();
    }
  }

  // Process each linked entity
  return await Promise.all(
    linkedEntities.map(async (linkedEntity) => {
      const result = await addLinkedEntity({
        entityType,
        linkedEntity,
        mainEntityStartNumber,
      });
      return {
        id: result.id,
        dbId: linkedEntity.dbId,
        isNew: !linkedEntity.dbId,
      };
    })
  );
}

/**
 * Add a linked entity
 */
async function addLinkedEntity({
  entityType,
  linkedEntity,
  mainEntityStartNumber,
}: {
  entityType: EntityType;
  linkedEntity: LinkedEntityFormData;
  mainEntityStartNumber: number;
}): Promise<Client> {
  const { user } = await validateSession();
  if (!user) {
    throw new Error("User not found");
  }

  const linkedEntityReference = await generateEntityReference({
    entityType,
    organizationId: user.organizationId,
    isMainEntity: false,
    mainEntityStartNumber,
  });

  const { isActive } = linkedEntity;

  let mainEntityReference: EntityReferenceValues | undefined;
  if (!isActive) {
    mainEntityReference = await generateEntityReference({
      entityType,
      organizationId: user.organizationId,
      isMainEntity: true,
      mainEntityStartNumber,
    });
  }

  if (entityType === "client") {
    const client = await db.client.upsert({
      where: { id: linkedEntity.dbId || "" },
      update: {
        firstName: linkedEntity.firstName,
        lastName: linkedEntity.lastName,
        civility: linkedEntity.civility || "",
        birthDate: linkedEntity.birthDate
          ? new Date(linkedEntity.birthDate)
          : undefined,
        familyNumber: mainEntityReference?.familyNumber,
        startNumber: mainEntityReference?.startNumber,
        birthPlace: linkedEntity.birthPlace || "",
        nationality: linkedEntity.nationality || "",
        profession: linkedEntity.profession || "",
        address: linkedEntity.address,
        postalCode: linkedEntity.postalCode,
        city: linkedEntity.city,
        country: linkedEntity.country,
        phone: linkedEntity.phone || "",
        rating: linkedEntity.rating || 0,
        homePhone: linkedEntity.homePhone || "",
        officePhone: linkedEntity.officePhone || "",
        email: linkedEntity.email || "",
        info: linkedEntity.info || "",
      },
      create: {
        reference: `CLI${Date.now()}`,
        organization: { connect: { id: user.organizationId } },
        prefix: linkedEntityReference.prefix,
        startNumber: linkedEntityReference.startNumber,
        familyNumber: linkedEntityReference.familyNumber,
        fetishNumber: linkedEntityReference.fetishNumber,
        year: linkedEntityReference.year,
        firstName: linkedEntity.firstName,
        lastName: linkedEntity.lastName,
        civility: linkedEntity.civility || "",
        birthDate: linkedEntity.birthDate
          ? new Date(linkedEntity.birthDate)
          : undefined,
        birthPlace: linkedEntity.birthPlace || "",
        nationality: linkedEntity.nationality || "",
        profession: linkedEntity.profession || "",
        rating: linkedEntity.rating || 0,
        address: linkedEntity.address,
        postalCode: linkedEntity.postalCode,
        city: linkedEntity.city,
        country: linkedEntity.country,
        phone: linkedEntity.phone || "",
        homePhone: linkedEntity.homePhone || "",
        officePhone: linkedEntity.officePhone || "",
        email: linkedEntity.email || "",
        info: linkedEntity.info || "",
      },
    });

    console.log("linkedEntity", linkedEntity);

    // Prepare upload promises to run in parallel
    const uploadPromises: Promise<unknown>[] = [];

    // Handle photo
    let photoUploadPromise: Promise<string | undefined> | null = null;
    if (linkedEntity.photo instanceof File) {
      photoUploadPromise = deleteAndUploadPhoto({
        photoFile: linkedEntity.photo,
        entityId: client.id,
        entityType,
        createdBy: user.id,
        prisma: db,
      });
      uploadPromises.push(photoUploadPromise);
    } else if (linkedEntity.photo === TO_DELETE) {
      uploadPromises.push(
        deleteAndUploadPhoto({
          photoFile: linkedEntity.photo,
          entityId: client.id,
          entityType,
          createdBy: user.id,
          prisma: db,
        })
      );
    }

    // Handle documents
    if (!isEmpty(linkedEntity.documents)) {
      const documentFiles = linkedEntity.documents.map((doc) => {
        if (doc.file instanceof File) {
          return doc.file;
        }
        return doc.url;
      });

      uploadPromises.push(
        deleteAndUploadDocuments({
          documentFiles,
          entityId: client.id,
          entityType,
          createdBy: user.id,
          prisma: db,
        })
      );
    }

    // Wait for all uploads in parallel
    await Promise.all(uploadPromises);

    // Update photo URL if needed
    if (photoUploadPromise && linkedEntity.photo instanceof File) {
      const photoUrl = await photoUploadPromise;
      if (photoUrl) {
        await db.client.update({
          where: { id: client.id },
          data: { photo: photoUrl },
        });
      }
    }

    return client;
  }

  throw new Error(`Add linked entity not implemented for type: ${entityType}`);
}

/**
 * Create secondary addresses for an entity
 */
export async function createSecondaryAddresses({
  entityType,
  entityId,
  addresses,
  prisma,
}: {
  entityType: EntityType;
  entityId: string;
  addresses: SecondaryAddressTyped[];
  prisma: PrismaClient;
}): Promise<void> {
  if (addresses.length === 0) return;

  const factory = entityFactory.withTransaction(prisma);
  const relationField = factory.getSecondaryAddressRelationField(entityType);

  const dataToCreate = addresses.map(
    (addr): Prisma.SecondaryAddressCreateManyInput => {
      const baseData: Prisma.SecondaryAddressCreateManyInput = {
        address: addr.address,
        postalCode: addr.postalCode,
        city: addr.city,
        country: addr.country,
        email: addr.email || undefined,
        phone: addr.phone || undefined,
        fax: addr.fax || undefined,
        clientId: entityType === "client" ? entityId : undefined,
        // Add other entity types as we expand
      };

      return baseData;
    }
  );

  await prisma.secondaryAddress.createMany({
    data: dataToCreate,
  });
}

/**
 * Upsert secondary addresses
 */
export async function upsertSecondaryAddresses({
  entityType,
  entityId,
  addresses,
  prisma,
}: {
  entityType: EntityType;
  entityId: string;
  addresses: SecondaryAddressTyped[];
  prisma: PrismaClient;
}): Promise<void> {
  if (addresses.length === 0) return;

  await Promise.all(
    addresses.map((addr) => {
      if (addr.dbId) {
        const updateData: Prisma.SecondaryAddressUpdateInput = {
          address: addr.address,
          postalCode: addr.postalCode,
          city: addr.city,
          country: addr.country,
          email: addr.email || undefined,
          phone: addr.phone || undefined,
          fax: addr.fax || undefined,
          officePhone: addr.officePhone || undefined,
        };

        return prisma.secondaryAddress.update({
          where: { id: addr.dbId },
          data: updateData,
        });
      } else {
        const createData: Prisma.SecondaryAddressCreateInput = {
          address: addr.address,
          postalCode: addr.postalCode,
          city: addr.city,
          country: addr.country,
          email: addr.email || undefined,
          phone: addr.phone || undefined,
          fax: addr.fax || undefined,
          officePhone: addr.officePhone || undefined,
          client:
            entityType === "client" ? { connect: { id: entityId } } : undefined,
          // Add other entity types as we expand
        };

        return prisma.secondaryAddress.create({
          data: createData,
        });
      }
    })
  );
}

/**
 * Create entity links (for linked entities)
 */
export async function createEntityLinks({
  entityType,
  mainEntityId,
  linkedEntitiesResults,
  linkedEntities,
  prisma,
}: {
  entityType: EntityType;
  mainEntityId: string;
  linkedEntitiesResults: LinkedEntityResult[];
  linkedEntities: LinkedEntityFormData[];
  prisma: PrismaClient;
}): Promise<void> {
  if (linkedEntities.length === 0) return;

  if (entityType === "client") {
    await prisma.payerLink.createMany({
      data: linkedEntitiesResults.map((linkedEntity, index) => ({
        payerId: mainEntityId,
        clientId: linkedEntity.id,
        relationship: linkedEntities[index].relationship || "",
        isActive: true,
        startDate: new Date(),
      })),
    });
  }
}

/**
 * Upsert entity links
 */
export async function upsertEntityLinks({
  entityType,
  mainEntityId,
  linkedEntitiesResults,
  linkedEntities,
  prisma,
}: {
  entityType: EntityType;
  mainEntityId: string;
  linkedEntitiesResults: LinkedEntityResult[];
  linkedEntities: LinkedEntityFormData[];
  prisma: PrismaClient;
}): Promise<void> {
  if (linkedEntities.length === 0) return;

  if (entityType === "client") {
    await Promise.all(
      linkedEntitiesResults.map((linkedEntity, index) =>
        prisma.payerLink.upsert({
          where: {
            payerId_clientId: {
              payerId: mainEntityId,
              clientId: linkedEntity.id,
            },
          },
          create: {
            payerId: mainEntityId,
            clientId: linkedEntity.id,
            relationship: linkedEntities[index].relationship || "",
            isActive: linkedEntities[index].isActive ?? true,
            startDate: new Date(),
          },
          update: {
            relationship: linkedEntities[index].relationship || "",
            isActive: linkedEntities[index].isActive ?? true,
          },
        })
      )
    );
  }
}
