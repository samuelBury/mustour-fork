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
  if (entityType === "client") {
    return generateClientReference({
      organizationId,
      isMainClient: isMainEntity,
      mainClientStartNumber: mainEntityStartNumber,
    });
  }

  if (entityType === "company") {
    return generateCompanyReference({
      organizationId,
    });
  }

  if (entityType === "supplier") {
    return generateSupplierReference({
      organizationId,
    });
  }

  throw new Error(`Reference generation not implemented for entity type: ${entityType}`);
}

/**
 * Generate reference for client entity
 */
export async function generateClientReference({
  organizationId,
  isMainClient,
  mainClientStartNumber,
}: {
  organizationId: string;
  isMainClient: boolean;
  mainClientStartNumber?: number;
}): Promise<EntityReferenceValues> {
  // Use entityFactory to get reference config from database
  const referenceConfig = await entityFactory.getReferenceConfig(
    "client",
    organizationId
  );


  let startNumber: number;
  let familyNumber: number;

  console.log({ isMainClient, mainClientStartNumber });

  if (isMainClient) {
    const lastMainClient = await db.client.findFirst({
      where: {
        organizationId,
        familyNumber: 1,
      },
      orderBy: {
        startNumber: "desc",
      },
    });

    startNumber = lastMainClient
      ? lastMainClient.startNumber + 1
      : referenceConfig?.startNumber || 1;
    familyNumber = 1;
  } else {
    if (!mainClientStartNumber) {
      throw new Error(
        "Main client start number is required for linked clients"
      );
    }
    startNumber = mainClientStartNumber;

    const lastLinkedClient = await db.client.findFirst({
      where: {
        organizationId,
        startNumber: mainClientStartNumber,
        NOT: {
          familyNumber: 1,
        },
      },
      orderBy: {
        familyNumber: "desc",
      },
    });

    familyNumber = lastLinkedClient ? lastLinkedClient.familyNumber + 1 : 2;
  }

  const currentYear = new Date().getFullYear();

  return {
    prefix: referenceConfig?.prefix || "26",
    startNumber,
    year: referenceConfig?.currentYear ? currentYear : null,
    fetishNumber: referenceConfig?.fetishNumber || 1,
    familyNumber,
  };
}

/**
 * Generate reference for company entity
 * Format: SOC-YYYY-NNNNN (e.g., SOC-2024-00001)
 */
export async function generateCompanyReference({
  organizationId,
}: {
  organizationId: string;
}): Promise<EntityReferenceValues> {
  const currentYear = new Date().getFullYear();

  // Get the last company for this organization and year
  const lastCompany = await db.company.findFirst({
    where: {
      organizationId,
      reference: {
        startsWith: `SOC-${currentYear}-`,
      },
    },
    orderBy: {
      reference: "desc",
    },
  });

  let nextNumber = 1;

  if (lastCompany) {
    // Extract the number from the reference (SOC-2024-00001 -> 1)
    const parts = lastCompany.reference.split("-");
    if (parts.length === 3) {
      const lastNumber = parseInt(parts[2], 10);
      if (!isNaN(lastNumber)) {
        nextNumber = lastNumber + 1;
      }
    }
  }

  return {
    prefix: "SOC",
    startNumber: nextNumber,
    year: currentYear,
    fetishNumber: 1, // Not used for companies but required by the type
    familyNumber: 1, // Not used for companies but required by the type
  };
}

/**
 * Generate reference for supplier entity
 * Format: FRN-YYYY-NNNNN (e.g., FRN-2024-00001)
 */
export async function generateSupplierReference({
  organizationId,
}: {
  organizationId: string;
}): Promise<EntityReferenceValues> {
  const currentYear = new Date().getFullYear();

  // Get the last supplier for this organization and year
  const lastSupplier = await db.supplier.findFirst({
    where: {
      organizationId,
      reference: {
        startsWith: `FRN-${currentYear}-`,
      },
    },
    orderBy: {
      reference: "desc",
    },
  });

  let nextNumber = 1;

  if (lastSupplier) {
    // Extract the number from the reference (FRN-2024-00001 -> 1)
    const parts = lastSupplier.reference.split("-");
    if (parts.length === 3) {
      const lastNumber = parseInt(parts[2], 10);
      if (!isNaN(lastNumber)) {
        nextNumber = lastNumber + 1;
      }
    }
  }

  return {
    prefix: "FRN",
    startNumber: nextNumber,
    year: currentYear,
    fetishNumber: 1, // Not used for suppliers but required by the type
    familyNumber: 1, // Not used for suppliers but required by the type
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

  // Company and Supplier format: PREFIX-YYYY-NNNNN (e.g., SOC-2024-00001, FRN-2024-00001)
  if (entityType === "company" || entityType === "supplier") {
    return `${prefix}-${year}-${startNumber.toString().padStart(5, "0")}`;
  }

  // Client format: PREFIX-YEAR-START-FETISH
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