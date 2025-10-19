import { PrismaClient, Client } from "@prisma/client";
import { db } from "@/lib/database/db";
import { entityFactory } from "@/lib/entity/entityFactory";
import { EntityType, BaseEntity, EntitySearchParams } from "@/types/entity";

/**
 * Generic entity queries repository
 * Handles all read operations for entities
 */

/**
 * Find an entity by ID
 */
export async function findEntityById(
  entityType: EntityType,
  entityId: string,
  prisma: PrismaClient = db
): Promise<BaseEntity | null> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entity = await model.findUnique({
    where: { id: entityId },
  });

  return entity as BaseEntity | null;
}

/**
 * Find an entity with relations
 */
export async function findEntityWithRelations(
  entityType: EntityType,
  entityId: string,
  prisma: PrismaClient = db
): Promise<BaseEntity | null> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const includeClause = getEntityIncludeClause(entityType);

  const entity = await model.findUnique({
    where: { id: entityId },
    include: includeClause,
  });

  return entity as BaseEntity | null;
}

/**
 * Search entities based on criteria
 */
export async function searchEntities(
  entityType: EntityType,
  params: EntitySearchParams,
  prisma: PrismaClient = db
): Promise<BaseEntity[]> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const whereClause = {
    organizationId: params.organizationId,
    ...params.filters,
  };

  const entities = await model.findMany({
    where: whereClause,
    take: params.limit,
    skip: params.offset,
    orderBy: params.orderBy ? {
      [params.orderBy]: params.orderDirection || 'asc'
    } : undefined,
  });

  return entities as BaseEntity[];
}

/**
 * Find first entity matching criteria
 */
export async function findFirstEntity(
  entityType: EntityType,
  where: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<BaseEntity | null> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entity = await model.findFirst({
    where,
  });

  return entity as BaseEntity | null;
}

/**
 * Count entities matching criteria
 */
export async function countEntities(
  entityType: EntityType,
  where: Record<string, unknown>,
  prisma: PrismaClient = db
): Promise<number> {
  const factory = entityFactory.withTransaction(prisma);

  if (entityType === "client") {
    return await prisma.client.count({ where });
  }

  throw new Error(`Count not implemented for entity type: ${entityType}`);
}

/**
 * Check if entity exists by unique fields
 */
export async function checkEntityDuplicate(
  entityType: EntityType,
  uniqueFields: Record<string, unknown>,
  excludeId?: string,
  prisma: PrismaClient = db
): Promise<BaseEntity | null> {
  const factory = entityFactory.withTransaction(prisma);

  if (entityType === "client") {
    const clientFields = uniqueFields as {
      firstName: string;
      lastName: string;
      address: string;
      postalCode: string;
      city: string;
      country: string;
    };

    const whereClause = {
      firstName: clientFields.firstName,
      lastName: clientFields.lastName,
      address: clientFields.address,
      postalCode: clientFields.postalCode,
      city: clientFields.city,
      country: clientFields.country,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };

    const client = await prisma.client.findFirst({
      where: whereClause,
    });

    return client as BaseEntity | null;
  }

  throw new Error(`Duplicate check not implemented for entity type: ${entityType}`);
}

/**
 * Get entity by organization
 */
export async function findEntitiesByOrganization(
  entityType: EntityType,
  organizationId: string,
  limit?: number,
  prisma: PrismaClient = db
): Promise<BaseEntity[]> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const entities = await model.findMany({
    where: { organizationId },
    take: limit,
    orderBy: { createdAt: 'desc' },
  });

  return entities as BaseEntity[];
}

/**
 * Helper function to get include clause based on entity type
 */
function getEntityIncludeClause(entityType: EntityType) {
  if (entityType === "client") {
    return {
      documents: true,
      secondaryAddresses: true,
      linkedClients: {
        include: {
          client: true,
        },
      },
      payingFor: {
        include: {
          payer: true,
        },
      },
      commercialFollowUps: true,
      commercialActions: true,
      companyClients: true,
    };
  }

  // Default include for future entity types
  return {
    documents: true,
  };
}

/**
 * Get entity with specific relations
 */
export async function findEntityWithSpecificRelations(
  entityType: EntityType,
  entityId: string,
  relations: string[],
  prisma: PrismaClient = db
): Promise<BaseEntity | null> {
  const factory = entityFactory.withTransaction(prisma);
  const model = factory.getModel(entityType);

  const includeClause = relations.reduce((acc, relation) => {
    acc[relation] = true;
    return acc;
  }, {} as Record<string, boolean>);

  const entity = await model.findUnique({
    where: { id: entityId },
    include: includeClause,
  });

  return entity as BaseEntity | null;
}