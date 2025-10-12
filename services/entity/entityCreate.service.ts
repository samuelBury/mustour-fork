import { PrismaClient } from "@prisma/client";
import { db } from "@/lib/database/db";
import { entityFactory } from "@/lib/entity/entityFactory";
import {
  EntityType,
  EntityFormDataExtended,
  EntityOperationResult,
  BaseEntity,
} from "@/types/entity";
import {
  checkEntityExists,
  createMainEntity,
  processLinkedEntities,
  createSecondaryAddresses,
  createEntityLinks,
} from "@/lib/entity/request";
import { generateEntityReference } from "@/lib/entity/reference";
import {
  deleteAndUploadPhoto,
  deleteAndUploadDocuments,
} from "@/lib/entity/utils/fileManager";
import { isEmpty } from "@/utils/checker";
import { logger } from "@/utils/logger";

interface ClientEntity extends BaseEntity {
  startNumber: number;
}

/**
 * Service handling entity creation
 */
class EntityCreateService {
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
    try {
      // Check if entity already exists
      const existingEntity = await checkEntityExists(entityType, input);
      if (existingEntity) {
        return {
          success: false,
          error: "Entity already exists",
          code: "ENTITY_ALREADY_EXISTS",
        };
      }

      // Use transaction for atomic operation
      const result = await db.$transaction(
        async (prisma: PrismaClient) => {
          const transactionFactory = this.factory.withTransaction(prisma);

          // Generate reference for main entity
          const mainEntityReference = await generateEntityReference({
            entityType,
            organizationId,
            isMainEntity: true,
          });

          // Create main entity
          const entity = await createMainEntity({
            entityType,
            input,
            organizationId,
            mainEntityReference,
            prisma,
          });

          // Handle photo upload if provided
          const photoUrl = input.photoFile
            ? await deleteAndUploadPhoto({
                photoFile: input.photoFile,
                entityId: entity.id,
                entityType,
                createdBy: userId,
              })
            : undefined;

          if (photoUrl) {
            const model = transactionFactory.getModel(entityType);
            await model.update({
              where: { id: entity.id },
              data: { photo: photoUrl },
            });
          }

          // Handle document uploads
          if (!isEmpty(input.documentFiles)) {
            await deleteAndUploadDocuments({
              documentFiles: input.documentFiles,
              documentsToDelete: input.documentsToDelete,
              entityId: entity.id,
              entityType,
              createdBy: userId,
              prisma,
            });
          }

          // Process linked entities - all entity types support this
          let linkedEntitiesResults = [];
          if (input.linkedClients) {
            const clientEntity = entity as ClientEntity;
            linkedEntitiesResults = await processLinkedEntities({
              entityType,
              linkedEntities: input.linkedClients,
              mainEntityStartNumber: clientEntity.startNumber,
            });
          }

          // Create secondary addresses - all entity types support this
          if (input.secondaryAddresses) {
            await createSecondaryAddresses({
              entityType,
              entityId: entity.id,
              addresses: input.secondaryAddresses,
              prisma,
            });
          }

          // Create entity links if there are linked entities
          if (linkedEntitiesResults.length > 0 && input.linkedClients) {
            await createEntityLinks({
              entityType,
              mainEntityId: entity.id,
              linkedEntitiesResults,
              linkedEntities: input.linkedClients,
              prisma,
            });
          }

          return entity;
        },
        {
          timeout: 30000,
        }
      );

      return {
        success: true,
        data: result as BaseEntity,
      };
    } catch (error) {
      if (error instanceof Error) {
        logger({
          message: `Error creating ${entityType}`,
          context: error,
        }).error();
      }
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        code: "SERVER_ERROR",
      };
    }
  }
}

// Export singleton instance
export const entityCreateService = new EntityCreateService();
