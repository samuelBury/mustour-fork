import { PrismaClient } from "@prisma/client";
import { db } from "@/lib/database/db";
import { entityFactory } from "@/lib/entity/entityFactory";
import { EntityType, BaseEntity } from "@/types/entity";

interface ClientCreateData {
  reference: string;
  organizationId: string;
  prefix: string;
  startNumber: number;
  fetishNumber: number;
  year: number;
  familyNumber: number;
  firstName?: string;
  lastName?: string;
  civility?: string;
  birthDate?: string;
  birthPlace?: string;
  nationality?: string;
  profession?: string;
  rating?: number;
  photo?: string | File;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  phone?: string;
  homePhone?: string;
  officePhone?: string;
  email?: string;
  info?: string;
}

/**
 * Generic entity mutations repository
 * Handles all write operations for entities
 */

/**
 * Create a new entity
 */
export async function createEntity(
  entityType: EntityType,
  data: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<BaseEntity> {
  if (entityType === "client") {
    const clientData = data as unknown as ClientCreateData;

    const entity = await prisma.client.create({
      data: {
        reference: clientData.reference,
        prefix: clientData.prefix,
        startNumber: clientData.startNumber,
        fetishNumber: clientData.fetishNumber,
        year: clientData.year,
        familyNumber: clientData.familyNumber,
        firstName: clientData.firstName,
        lastName: clientData.lastName,
        civility: clientData.civility,
        birthDate: clientData.birthDate ? new Date(clientData.birthDate) : undefined,
        birthPlace: clientData.birthPlace,
        nationality: clientData.nationality,
        profession: clientData.profession,
        rating: clientData.rating,
        photo: clientData.photo as string | undefined,
        address: clientData.address,
        postalCode: clientData.postalCode,
        city: clientData.city,
        country: clientData.country,
        phone: clientData.phone,
        homePhone: clientData.homePhone,
        officePhone: clientData.officePhone,
        email: clientData.email,
        info: clientData.info,
        organizationId: clientData.organizationId,
      },
    });

    return entity as BaseEntity;
  }

  throw new Error(`Create not implemented for entity type: ${entityType}`);
}

/**
 * Update an entity
 */
export async function updateEntity(
  entityType: EntityType,
  entityId: string,
  data: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<BaseEntity> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entity = await model.update({
    where: { id: entityId },
    data,
  });

  return entity as BaseEntity;
}

/**
 * Delete an entity
 */
export async function deleteEntity(
  entityType: EntityType,
  entityId: string,
  prisma: PrismaClient = db
): Promise<BaseEntity> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entity = await model.delete({
    where: { id: entityId },
  });

  return entity as BaseEntity;
}

/**
 * Delete multiple entities
 */
export async function deleteEntities(
  entityType: EntityType,
  entityIds: string[],
  prisma: PrismaClient = db
): Promise<number> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const result = await model.deleteMany({
    where: { id: { in: entityIds } },
  });

  return result.count;
}

/**
 * Upsert an entity (create or update)
 */
export async function upsertEntity(
  entityType: EntityType,
  where: Record<string, unknown>,
  create: Record<string, unknown>,
  update: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<BaseEntity> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entity = await model.upsert({
    where,
    create,
    update,
  });

  return entity as BaseEntity;
}

/**
 * Create multiple entities
 */
export async function createManyEntities(
  entityType: EntityType,
  data: Record<string, unknown>[],
  prisma: PrismaClient = db
): Promise<number> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const result = await model.createMany({
    data,
  });

  return result.count;
}

/**
 * Update multiple entities
 */
export async function updateManyEntities(
  entityType: EntityType,
  where: Record<string, unknown>,
  data: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<number> {
  if (entityType === "client") {
    const result = await prisma.client.updateMany({
      where,
      data,
    });
    return result.count;
  }

  throw new Error(`Update many not implemented for entity type: ${entityType}`);
}

/**
 * Create secondary addresses for an entity
 */
export async function createEntitySecondaryAddresses(
  entityType: EntityType,
  entityId: string,
  addresses: Array<{
    address: string;
    postalCode: string;
    city: string;
    country: string;
    email?: string;
    phone?: string;
    fax?: string;
    officePhone?: string;
  }>,
  prisma: PrismaClient = db
): Promise<number> {
  const relationField = entityFactory.getSecondaryAddressRelationField(entityType);

  const result = await prisma.secondaryAddress.createMany({
    data: addresses.map(addr => ({
      ...addr,
      [relationField]: entityId,
    })) as Array<{
      address: string;
      postalCode: string;
      city: string;
      country: string;
      email?: string;
      phone?: string;
      fax?: string;
      officePhone?: string;
      clientId: string;
    }>,
  });

  return result.count;
}

/**
 * Delete secondary addresses
 */
export async function deleteEntitySecondaryAddresses(
  addressIds: string[],
  prisma: PrismaClient = db
): Promise<number> {
  const result = await prisma.secondaryAddress.deleteMany({
    where: { id: { in: addressIds } },
  });

  return result.count;
}

/**
 * Create entity link (for linked entities)
 */
export async function createEntityLink(
  entityType: EntityType,
  mainEntityId: string,
  linkedEntityId: string,
  relationship: string,
  isActive: boolean = true,
  prisma: PrismaClient = db
): Promise<unknown> {
  if (entityType === "client") {
    return await prisma.payerLink.create({
      data: {
        payerId: mainEntityId,
        clientId: linkedEntityId,
        relationship,
        isActive,
        startDate: new Date(),
      },
    });
  }

  throw new Error(`Entity link creation not implemented for entity type: ${entityType}`);
}

/**
 * Delete entity links
 */
export async function deleteEntityLinks(
  entityType: EntityType,
  mainEntityId: string,
  linkedEntityIds: string[],
  prisma: PrismaClient = db
): Promise<number> {
  if (entityType === "client") {
    const result = await prisma.payerLink.deleteMany({
      where: {
        payerId: mainEntityId,
        clientId: { in: linkedEntityIds },
      },
    });
    return result.count;
  }

  throw new Error(`Entity link deletion not implemented for entity type: ${entityType}`);
}