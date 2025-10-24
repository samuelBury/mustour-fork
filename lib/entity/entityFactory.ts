import { PrismaClient } from "@prisma/client";
import { db } from "@/lib/database/db";
import { EntityType, EntityModel, EntityConfig } from "@/types/entity";
import { clientSchema, linkedClientSchema, secondaryAddressSchema } from "@/types/client";
import { companySchema, employeeSchema } from "@/types/company";
import { supplierSchema } from "@/types/supplier";

/**
 * Entity configurations - defines how each entity type behaves
 * Object-based architecture for easy extension
 */
const entityConfigurations: Record<EntityType, EntityConfig> = {
  client: {
    entityType: "client",
    tableName: "client",
    referencePrefix: "CLI",
    features: {
      hasLinkedEntities: true,
      hasSecondaryAddresses: true,
      hasDocuments: true,
      hasPhoto: true,
      hasRating: true,
      hasCommercialTracking: true,
    },
    validation: {
      mainSchema: clientSchema,
      linkedSchema: linkedClientSchema,
      secondaryAddressSchema: secondaryAddressSchema,
    },
  },
  company: {
    entityType: "company",
    tableName: "companies",
    referencePrefix: "SOC",
    features: {
      hasLinkedEntities: true, // Pour les employés
      hasSecondaryAddresses: false,
      hasDocuments: true,
      hasPhoto: true, // Pour le logo
      hasRating: true,
      hasCommercialTracking: true,
    },
    validation: {
      mainSchema: companySchema,
      linkedSchema: employeeSchema,
      secondaryAddressSchema: secondaryAddressSchema,
    },
  },
  employee: {
    entityType: "employee",
    tableName: "employees",
    referencePrefix: "EMP",
    features: {
      hasLinkedEntities: false,
      hasSecondaryAddresses: false,
      hasDocuments: true,
      hasPhoto: true,
      hasRating: false,
      hasCommercialTracking: false,
    },
    validation: {
      mainSchema: employeeSchema,
    },
  },
  supplier: {
    entityType: "supplier",
    tableName: "suppliers",
    referencePrefix: "FRN",
    features: {
      hasLinkedEntities: true, // Pour les employés
      hasSecondaryAddresses: true,
      hasDocuments: true,
      hasPhoto: true, // Pour le logo
      hasRating: true,
      hasCommercialTracking: true,
    },
    validation: {
      mainSchema: supplierSchema,
      linkedSchema: employeeSchema, // Réutilise le même que company
      secondaryAddressSchema: secondaryAddressSchema,
    },
  },
};

/**
 * Model getters - maps entity types to their Prisma models
 */
const modelGetters: Record<EntityType, (prisma: PrismaClient) => EntityModel> = {
  client: (prisma) => prisma.client as unknown as EntityModel,
  company: (prisma) => prisma.company as unknown as EntityModel,
  employee: (prisma) => prisma.employee as unknown as EntityModel,
  supplier: (prisma) => prisma.supplier as unknown as EntityModel,
};

/**
 * Linked entity model getters
 */
const linkedEntityModelGetters: Partial<Record<EntityType, (prisma: PrismaClient) => unknown>> = {
  client: (prisma) => prisma.payerLink,
  company: (prisma) => prisma.employeeCompany,
  supplier: (prisma) => prisma.employeeCompany, // Réutilise la même table que company
  // employee doesn't have linked entities
};

/**
 * Document relation field mappings
 */
const documentRelationFields: Record<EntityType, string> = {
  client: "clientId",
  company: "companyId",
  employee: "employeeId",
  supplier: "supplierId",
};

/**
 * Secondary address relation field mappings
 */
const secondaryAddressRelationFields: Partial<Record<EntityType, string>> = {
  client: "clientId",
  company: "companyId",
  supplier: "supplierId",
  // employee doesn't have secondary addresses
};

/**
 * Factory class for getting the appropriate Prisma model based on entity type
 * Uses object-based architecture for clean extension
 */
export class EntityFactory {
  private prisma: PrismaClient;
  private configs: Record<EntityType, EntityConfig>;
  private models: Record<EntityType, (prisma: PrismaClient) => EntityModel>;

  constructor(prisma: PrismaClient = db) {
    this.prisma = prisma;
    this.configs = entityConfigurations;
    this.models = modelGetters;
  }

  /**
   * Get the configuration for an entity type
   */
  getConfig(entityType: EntityType): EntityConfig {
    const config = this.configs[entityType];
    if (!config) {
      throw new Error(`Entity type "${entityType}" is not supported`);
    }
    return config;
  }

  /**
   * Get the Prisma model for a given entity type
   */
  getModel(entityType: EntityType): EntityModel {
    const modelGetter = this.models[entityType];
    if (!modelGetter) {
      throw new Error(`Entity type "${entityType}" is not supported`);
    }
    return modelGetter(this.prisma);
  }

  /**
   * Get the document relation field name
   */
  getDocumentRelationField(entityType: EntityType): string {
    const field = documentRelationFields[entityType];
    if (!field) {
      throw new Error(`Entity type "${entityType}" does not support documents`);
    }
    return field;
  }

  /**
   * Get the secondary address relation field name
   */
  getSecondaryAddressRelationField(entityType: EntityType): string {
    const field = secondaryAddressRelationFields[entityType];
    if (!field) {
      throw new Error(`Entity type "${entityType}" does not support secondary addresses`);
    }
    return field;
  }

  /**
   * Get the linked entity model
   */
  getLinkedEntityModel(entityType: EntityType) {
    const modelGetter = linkedEntityModelGetters[entityType];
    if (!modelGetter) {
      throw new Error(`Entity type "${entityType}" does not support linked entities`);
    }
    return modelGetter(this.prisma);
  }

  /**
   * Get the reference prefix for an entity type
   */
  getReferencePrefix(entityType: EntityType): string {
    return this.getConfig(entityType).referencePrefix;
  }

  /**
   * Check if an entity type supports a specific feature
   */
  hasFeature(entityType: EntityType, feature: keyof EntityConfig["features"]): boolean {
    const config = this.getConfig(entityType);
    return config.features[feature] || false;
  }

  /**
   * Get all features for an entity type
   */
  getFeatures(entityType: EntityType): EntityConfig["features"] {
    return this.getConfig(entityType).features;
  }

  /**
   * Get validation schemas for an entity type
   */
  getValidationSchemas(entityType: EntityType): EntityConfig["validation"] {
    return this.getConfig(entityType).validation;
  }

  /**
   * Get the database connection for transactions
   */
  getDatabase(): PrismaClient {
    return this.prisma;
  }

  /**
   * Create a new factory instance with a transaction prisma client
   */
  withTransaction(prisma: PrismaClient): EntityFactory {
    return new EntityFactory(prisma);
  }

  /**
   * Get reference configuration from database for an entity type
   * For client entity, fetches config from settings table
   * Returns null if no config found (will use default values)
   */
  async getReferenceConfig(
    entityType: EntityType,
    organizationId: string
  ): Promise<{
    prefix: string;
    startNumber: number;
    currentYear: boolean;
    fetishNumber: number;
  } | null> {
    if (entityType === "client") {
      const settings = await this.prisma.settings.findFirst({
        where: {
          organizationId,
          key: "reference",
        },
        include: {
          reference: true,
        },
      });
      return settings?.reference || null;
    }

    // For other entity types, return null
    // They will use static config or their own logic
    return null;
  }
}

// Export a singleton instance
export const entityFactory = new EntityFactory();