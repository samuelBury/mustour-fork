import { entityFactory } from "@/lib/entity/entityFactory";
import {
  EntityType,
  EntityFormDataExtended,
  EntityOperationResult,
  EntitySearchParams,
  BaseEntity,
} from "@/types/entity";
import { entityCreateService } from "./entityCreate.service";
import { entityUpdateService } from "./entityUpdate.service";
import { validateEntityAccess } from "@/lib/entity/request";
import { logger } from "@/utils/logger";

/**
 * Main entity service - orchestrates entity operations
 * Delegates complex operations to specialized services
 */
class EntityService {
  private factory = entityFactory;

  /**
   * Create a new entity with all related data
   */
  async create(
    entityType: EntityType,
    input: EntityFormDataExtended,
    organizationId: string,
    userId: string
  ): Promise<EntityOperationResult> {
    return entityCreateService.create(entityType, input, organizationId, userId);
  }

  /**
   * Update an existing entity with all related data
   */
  async update(
    entityType: EntityType,
    entityId: string,
    input: EntityFormDataExtended,
    userId: string
  ): Promise<EntityOperationResult> {
    return entityUpdateService.update(entityType, entityId, input, userId);
  }

  /**
   * Search entities based on parameters
   */
  async search(
    entityType: EntityType,
    params: EntitySearchParams
  ): Promise<EntityOperationResult<BaseEntity[]>> {
    try {
      const model = this.factory.getModel(entityType);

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

      return {
        success: true,
        data: entities as BaseEntity[],
      };
    } catch (error) {
      logger({ message: `Error searching ${entityType}`, context: error }).error();
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        code: "SERVER_ERROR"
      };
    }
  }

  /**
   * Find entity by ID
   */
  async findById(
    entityType: EntityType,
    entityId: string,
    includeRelations = false
  ): Promise<EntityOperationResult> {
    try {
      const model = this.factory.getModel(entityType);

      const includeClause = includeRelations
        ? this.getIncludeClause(entityType)
        : undefined;

      const entity = await model.findUnique({
        where: { id: entityId },
        include: includeClause,
      });

      if (!entity) {
        return {
          success: false,
          error: "Entity not found",
          code: "ENTITY_NOT_FOUND"
        };
      }

      return {
        success: true,
        data: entity as BaseEntity,
      };
    } catch (error) {
      logger({ message: `Error finding ${entityType}`, context: error }).error();
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        code: "SERVER_ERROR"
      };
    }
  }

  /**
   * Delete entity by ID
   */
  async delete(
    entityType: EntityType,
    entityId: string,
    userId: string
  ): Promise<EntityOperationResult> {
    try {
      const hasAccess = await validateEntityAccess(entityType, userId, entityId);
      if (!hasAccess) {
        return {
          success: false,
          error: "Unauthorized access",
          code: "UNAUTHORIZED"
        };
      }

      const model = this.factory.getModel(entityType);

      const entity = await model.delete({
        where: { id: entityId },
      });

      return {
        success: true,
        data: entity as BaseEntity,
      };
    } catch (error) {
      logger({ message: `Error deleting ${entityType}`, context: error }).error();
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        code: "SERVER_ERROR"
      };
    }
  }

  /**
   * Get the include clause for entity relations based on type
   */
  private getIncludeClause(entityType: EntityType) {
    if (entityType === "client") {
      return {
        documents: true,
        secondaryAddresses: true,
        linkedClients: true,
      };
    }

    if (entityType === "company") {
      return {
        documents: true,
        secondaryAddresses: false,
        employeeCompanies: {
          include: {
            employee: true
          }
        },
        companyClients: {
          include: {
            client: true
          }
        },
      };
    }

    if (entityType === "supplier") {
      return {
        documents: true,
        secondaryAddresses: true,
        employeeCompanies: {
          include: {
            employee: true
          }
        },
      };
    }

    // Default include for future entity types
    return {
      documents: true,
    };
  }
}

// Export singleton instance
export const entityService = new EntityService();