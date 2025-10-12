import { db } from "@/lib/database/db";
import { entityFactory } from "./entityFactory";
import { EntityType, EntityReferenceValues } from "@/types/entity";
import { Client } from "@prisma/client";

export type EntityReferenceResult = EntityReferenceValues;

interface ClientWithNumbers extends Client {
  startNumber: number;
  familyNumber: number;
  fetishNumber: number;
}

/**
 * Generate a unique reference for an entity
 * Handles both main entities and linked entities
 */
export async function generateEntityReference({
  entityType,
  organizationId,
  isMainEntity = true,
  mainEntityStartNumber,
}: {
  entityType: EntityType;
  organizationId: string;
  isMainEntity?: boolean;
  mainEntityStartNumber?: number;
}): Promise<EntityReferenceValues> {
  const factory = entityFactory;
  const prefix = factory.getReferencePrefix(entityType);
  const currentYear = new Date().getFullYear();

  if (entityType === "client") {
    return generateClientReference({
      organizationId,
      isMainEntity,
      mainEntityStartNumber,
      prefix,
      currentYear,
    });
  }

  throw new Error(`Reference generation not implemented for entity type: ${entityType}`);
}

/**
 * Generate reference for client entity
 */
async function generateClientReference({
  organizationId,
  isMainEntity,
  mainEntityStartNumber,
  prefix,
  currentYear,
}: {
  organizationId: string;
  isMainEntity: boolean;
  mainEntityStartNumber?: number;
  prefix: string;
  currentYear: number;
}): Promise<EntityReferenceValues> {
  // Get the last client created for this organization
  const lastClient = await db.client.findFirst({
    where: { organizationId },
    orderBy: { startNumber: "desc" },
  }) as ClientWithNumbers | null;

  let startNumber: number;
  let familyNumber: number;
  let fetishNumber: number;

  if (isMainEntity) {
    // For main clients, increment from the last client
    startNumber = (lastClient?.startNumber || 0) + 1;
    familyNumber = startNumber;
    fetishNumber = startNumber;
  } else {
    // For linked clients, use the main client's numbers
    if (!mainEntityStartNumber) {
      throw new Error("Main entity start number is required for linked entities");
    }

    // Find the last linked client with the same family number
    const lastLinkedClient = await db.client.findFirst({
      where: {
        organizationId,
        familyNumber: mainEntityStartNumber,
        startNumber: { not: mainEntityStartNumber },
      },
      orderBy: { fetishNumber: "desc" },
    }) as ClientWithNumbers | null;

    startNumber = mainEntityStartNumber;
    familyNumber = mainEntityStartNumber;

    // Increment fetish number for linked clients
    if (lastLinkedClient) {
      fetishNumber = lastLinkedClient.fetishNumber + 1;
    } else {
      // First linked client gets fetishNumber = familyNumber + 1
      fetishNumber = mainEntityStartNumber + 1;
    }
  }

  return {
    prefix,
    startNumber,
    familyNumber,
    fetishNumber,
    year: currentYear,
  };
}

/**
 * Format entity reference for display
 */
export function formatEntityReference(
  entityType: EntityType,
  referenceValues: EntityReferenceValues
): string {
  const { prefix, year, startNumber, fetishNumber } = referenceValues;

  // Format: PREFIX-YEAR-START-FETISH
  return `${prefix}-${year}-${startNumber.toString().padStart(5, "0")}-${fetishNumber.toString().padStart(5, "0")}`;
}

/**
 * Parse entity reference string
 */
export function parseEntityReference(
  reference: string
): { prefix: string; year: number; startNumber: number; fetishNumber: number } | null {
  const parts = reference.split("-");

  if (parts.length !== 4) {
    return null;
  }

  const [prefix, yearStr, startStr, fetishStr] = parts;

  const year = parseInt(yearStr, 10);
  const startNumber = parseInt(startStr, 10);
  const fetishNumber = parseInt(fetishStr, 10);

  if (isNaN(year) || isNaN(startNumber) || isNaN(fetishNumber)) {
    return null;
  }

  return {
    prefix,
    year,
    startNumber,
    fetishNumber,
  };
}

/**
 * Validate entity reference uniqueness
 */
export async function isEntityReferenceUnique(
  entityType: EntityType,
  reference: string,
  organizationId: string
): Promise<boolean> {
  const factory = entityFactory;
  const model = factory.getModel(entityType);

  const existing = await model.findFirst({
    where: {
      reference,
      organizationId,
    },
  });

  return !existing;
}

/**
 * Generate next available reference for an organization
 */
export async function getNextEntityReference(
  entityType: EntityType,
  organizationId: string
): Promise<string> {
  const referenceValues = await generateEntityReference({
    entityType,
    organizationId,
    isMainEntity: true,
  });

  return formatEntityReference(entityType, referenceValues);
}

/**
 * Regenerate reference for an existing entity
 */
export async function regenerateEntityReference(
  entityType: EntityType,
  entityId: string,
  organizationId: string
): Promise<EntityReferenceValues> {
  const factory = entityFactory;
  const model = factory.getModel(entityType);

  // Get the current entity
  const entity = await model.findUnique({
    where: { id: entityId },
  }) as ClientWithNumbers | null;

  if (!entity) {
    throw new Error("Entity not found");
  }

  // Check if it's a main entity or linked
  const isMainEntity = entity.startNumber === entity.familyNumber;

  // Generate new reference values
  return generateEntityReference({
    entityType,
    organizationId,
    isMainEntity,
    mainEntityStartNumber: isMainEntity ? undefined : entity.familyNumber,
  });
}