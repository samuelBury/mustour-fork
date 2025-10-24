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
  createEmployees,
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

interface CompanyEntityFormData extends EntityFormDataExtended {
  employees?: {
    id?: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    position?: string;
    departement?: string;
    birthDate?: string | Date;
    startDate?: string | Date;
    endDate?: string | Date;
    isActive?: boolean;
  }[];
}

interface SupplierEntityFormData extends CompanyEntityFormData {
  category?: string;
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

      // Generate reference BEFORE transaction to avoid DB connection conflicts
      const mainEntityReference = await generateEntityReference({
        entityType,
        organizationId,
        isMainEntity: true,
      });

      // ========== TRANSACTION: ONLY DATABASE OPERATIONS ==========

      const createdEntity = await db.$transaction(
        async (prisma: PrismaClient) => {
          // Create main entity
          const entity = await createMainEntity({
            entityType,
            input,
            organizationId,
            mainEntityReference,
            prisma,
          });

          // Create secondary addresses - all entity types support this
          if (input.secondaryAddresses) {
            await createSecondaryAddresses({
              entityType,
              entityId: entity.id,
              addresses: input.secondaryAddresses,
              prisma,
            });
          }

          return entity;
        }
      );

      // Cast to typed entity for linked entities
      const clientEntity = createdEntity as ClientEntity;

      // ========== FILE OPERATIONS AFTER TRANSACTION ==========

      // Process linked entities (needs entity.id)
      let linkedEntitiesResults = [];
      if (input.linkedClients) {
        linkedEntitiesResults = await processLinkedEntities({
          entityType,
          linkedEntities: input.linkedClients,
          mainEntityStartNumber: clientEntity.startNumber,
          documentsToDelete: input.documentsToDelete,
          prisma: db, // Use db, NOT transaction prisma
        });
      }

      // Prepare upload promises to run in parallel
      const uploadPromises: Promise<unknown>[] = [];

      // Handle photo upload if provided
      let photoUploadPromise: Promise<string | undefined> | null = null;
      if (input.photoFile) {
        photoUploadPromise = deleteAndUploadPhoto({
          photoFile: input.photoFile,
          entityId: createdEntity.id,
          entityType,
          createdBy: userId,
          prisma: db, // Use db, NOT transaction prisma
        });
        uploadPromises.push(photoUploadPromise);
      }

      // Handle document uploads
      if (!isEmpty(input.documentFiles)) {
        uploadPromises.push(
          deleteAndUploadDocuments({
            documentFiles: input.documentFiles,
            documentsToDelete: input.documentsToDelete,
            entityId: createdEntity.id,
            entityType,
            createdBy: userId,
            prisma: db, // Use db, NOT transaction prisma
          })
        );
      }

      // Wait for all uploads in parallel
      await Promise.all(uploadPromises);

      // Update entity with photo URL if photo was uploaded
      let finalEntity: BaseEntity = createdEntity;
      if (photoUploadPromise) {
        const photoUrl = await photoUploadPromise;
        if (photoUrl) {
          const model = this.factory.getModel(entityType);
          // Use correct field name based on entity type (logo for company/supplier, photo for others)
          const photoFieldName = entityType === "company" || entityType === "supplier" ? "logo" : "photo";
          finalEntity = (await model.update({
            where: { id: createdEntity.id },
            data: { [photoFieldName]: photoUrl },
          })) as BaseEntity;
        }
      }

      // Create entity links if there are linked entities (AFTER transaction)
      if (linkedEntitiesResults.length > 0 && input.linkedClients) {
        await createEntityLinks({
          entityType,
          mainEntityId: createdEntity.id,
          linkedEntitiesResults,
          linkedEntities: input.linkedClients,
          prisma: db, // Use db, NOT transaction prisma
        });
      }

      // Create employees for companies (AFTER transaction)
      if (entityType === "company") {
        const companyInput = input as CompanyEntityFormData;
        if (companyInput.employees && companyInput.employees.length > 0) {
          await createEmployees({
            companyId: createdEntity.id,
            employees: companyInput.employees,
            organizationId,
            prisma: db,
          });
        }
      }

      // Create employees for suppliers (AFTER transaction)
      if (entityType === "supplier") {
        const supplierInput = input as SupplierEntityFormData;
        if (supplierInput.employees && supplierInput.employees.length > 0) {
          await createEmployees({
            supplierId: createdEntity.id,
            employees: supplierInput.employees,
            organizationId,
            prisma: db,
          });
        }
      }

      return {
        success: true,
        data: finalEntity,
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
