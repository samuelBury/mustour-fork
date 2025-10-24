import { PrismaClient, Client } from "@prisma/client";
import { db } from "@/lib/database/db";
import { entityFactory } from "@/lib/entity/entityFactory";
import {
  EntityType,
  EntityFormData,
  EntityFormDataExtended,
  EntityOperationResult,
  BaseEntity,
} from "@/types/entity";
import {
  checkEntityExists,
  processLinkedEntities,
  upsertSecondaryAddresses,
  upsertEntityLinks,
  validateEntityAccess,
  updateEmployees,
} from "@/lib/entity/request";
import {
  deleteAndUploadPhoto,
  deleteAndUploadDocuments,
} from "@/lib/entity/utils/fileManager";
import { logger } from "@/utils/logger";

interface ClientEntity extends BaseEntity {
  startNumber: number;
}

interface ClientFormDataTyped extends EntityFormData {
  secondaryAddressesToDelete?: string[];
  firstName?: string;
  lastName?: string;
  civility?: string;
  birthDate?: string;
  birthPlace?: string;
  nationality?: string;
  profession?: string;
  rating?: number;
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

interface CompanyFormDataTyped extends EntityFormData {
  secondaryAddressesToDelete?: string[];
  name: string;
  nationality?: string;
  legalForm?: string;
  logo?: string;
  siret?: string;
  vatNumber?: string;
  rcs?: string;
  apeCode?: string;
  capital?: number;
  foundingDate?: string | Date;
  address?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
  sector?: string;
  rating?: number;
  description?: string;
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

interface SupplierFormDataTyped extends CompanyFormDataTyped {
  category?: string;
}

/**
 * Service handling entity updates
 */
class EntityUpdateService {
  private factory = entityFactory;

  /**
   * Update an existing entity with all related data
   */
  async update(
    entityType: EntityType,
    entityId: string,
    input: EntityFormDataExtended,
    userId: string
  ): Promise<EntityOperationResult> {
    try {
      // Validate access
      const hasAccess = await validateEntityAccess(
        entityType,
        userId,
        entityId
      );
      if (!hasAccess) {
        return {
          success: false,
          error: "Unauthorized access",
          code: "UNAUTHORIZED",
        };
      }

      // Get current entity BEFORE transaction (needed for processLinkedEntities)
      const model = this.factory.getModel(entityType);
      const currentEntity = await model.findUnique({
        where: { id: entityId },
      });

      if (!currentEntity) {
        return {
          success: false,
          error: "Entity not found",
          code: "ENTITY_NOT_FOUND",
        };
      }

      const clientEntity = currentEntity as ClientEntity;

      // ========== FILE OPERATIONS BEFORE TRANSACTION ==========

      // Process linked entities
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

      // Handle photo update
      let photoUploadPromise: Promise<string | undefined> | null = null;
      if (input.photoFile) {
        photoUploadPromise = deleteAndUploadPhoto({
          photoFile: input.photoFile,
          entityId,
          entityType,
          createdBy: userId,
          prisma: db, // Use db, NOT transaction prisma
        });
        uploadPromises.push(photoUploadPromise);
      }

      // Handle documents
      uploadPromises.push(
        deleteAndUploadDocuments({
          documentFiles: input.documentFiles || [],
          documentsToDelete: input.documentsToDelete,
          entityId,
          entityType,
          createdBy: userId,
          prisma: db, // Use db, NOT transaction prisma
        })
      );
      // Wait for all uploads in parallel
      await Promise.all(uploadPromises);

      // Get photoUrl from promise if it was uploaded
      const photoUrl = photoUploadPromise
        ? await photoUploadPromise
        : undefined;

      // ========== TRANSACTION: ONLY DATABASE OPERATIONS ==========

      const result = await db.$transaction(async (prisma: PrismaClient) => {
        const transactionFactory = this.factory.withTransaction(prisma);
        const transactionModel = transactionFactory.getModel(entityType);

        // Get current entity again to ensure it still exists
        const entity = await transactionModel.findUnique({
          where: { id: entityId },
        });

        if (!entity) {
          return {
            success: false,
            error: "Entity not found",
            code: "ENTITY_NOT_FOUND",
          };
        }

        const typedInput = input as ClientFormDataTyped;

        // Delete secondary addresses if requested
        if (typedInput.secondaryAddressesToDelete) {
          await prisma.secondaryAddress.deleteMany({
            where: { id: { in: typedInput.secondaryAddressesToDelete } },
          });
        }

        // Update main entity (with photoUrl from earlier uploads)
        const updatedEntity = await this.updateEntityData(
          entityType,
          entityId,
          input,
          photoUrl, // photoUrl from uploads done before transaction
          prisma
        );

        // Update secondary addresses
        if (input.secondaryAddresses && input.secondaryAddresses.length > 0) {
          await upsertSecondaryAddresses({
            entityType,
            entityId,
            addresses: input.secondaryAddresses,
            prisma,
          });
        }

        return updatedEntity;
      });

      if (result && typeof result === "object" && "error" in result) {
        return result as EntityOperationResult;
      }

      // ========== AFTER TRANSACTION: UPDATE ENTITY LINKS ==========

      // Update entity links (with linkedEntitiesResults from earlier)
      if (input.linkedClients && input.linkedClients.length > 0) {
        await upsertEntityLinks({
          entityType,
          mainEntityId: entityId,
          linkedEntitiesResults, // from processLinkedEntities done before transaction
          linkedEntities: input.linkedClients,
          prisma: db, // Use db, NOT transaction prisma
        });
      }

      // Update employees for companies
      if (entityType === "company") {
        const companyInput = input as CompanyFormDataTyped;
        if (companyInput.employees) {
          // Get organizationId from the company
          const company = await db.company.findUnique({
            where: { id: entityId },
            select: { organizationId: true },
          });

          if (company) {
            await updateEmployees({
              companyId: entityId,
              employees: companyInput.employees,
              organizationId: company.organizationId,
              prisma: db,
            });
          }
        }
      }

      // Update employees for suppliers
      if (entityType === "supplier") {
        const supplierInput = input as SupplierFormDataTyped;
        if (supplierInput.employees) {
          // Get organizationId from the supplier
          const supplier = await db.supplier.findUnique({
            where: { id: entityId },
            select: { organizationId: true },
          });

          if (supplier) {
            await updateEmployees({
              supplierId: entityId,
              employees: supplierInput.employees,
              organizationId: supplier.organizationId,
              prisma: db,
            });
          }
        }
      }

      return {
        success: true,
        data: result as BaseEntity,
      };
    } catch (error) {
      if (error instanceof Error) {
        logger({
          message: `Error updating ${entityType}`,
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

  /**
   * Update entity data based on type
   * This method handles the specific fields for each entity type
   */
  private async updateEntityData(
    entityType: EntityType,
    entityId: string,
    input: EntityFormDataExtended,
    photoUrl: string | undefined,
    prisma: PrismaClient
  ) {
    const factory = this.factory.withTransaction(prisma);
    const model = factory.getModel(entityType);

    // For client entity
    if (entityType === "client") {
      const typedInput = input as ClientFormDataTyped;
      const updateData = {
        firstName: typedInput.firstName,
        lastName: typedInput.lastName,
        civility: typedInput.civility,
        birthDate: typedInput.birthDate
          ? new Date(typedInput.birthDate)
          : undefined,
        birthPlace: typedInput.birthPlace,
        nationality: typedInput.nationality,
        profession: typedInput.profession,
        rating: typedInput.rating,
        ...(photoUrl && { photo: photoUrl }),
        address: typedInput.address,
        postalCode: typedInput.postalCode,
        city: typedInput.city,
        country: typedInput.country,
        phone: typedInput.phone,
        homePhone: typedInput.homePhone,
        officePhone: typedInput.officePhone,
        email: typedInput.email,
        info: typedInput.info,
      };

      return await model.update({
        where: { id: entityId },
        data: updateData,
      });
    }

    // For company entity
    if (entityType === "company") {
      const typedInput = input as CompanyFormDataTyped;
      const updateData = {
        name: typedInput.name,
        nationality: typedInput.nationality || null,
        legalForm: typedInput.legalForm || null,
        ...(photoUrl && { logo: photoUrl }),
        siret: typedInput.siret || null,
        vatNumber: typedInput.vatNumber || null,
        rcs: typedInput.rcs || null,
        apeCode: typedInput.apeCode || null,
        capital: typedInput.capital || null,
        foundingDate: typedInput.foundingDate
          ? new Date(typedInput.foundingDate)
          : null,
        address: typedInput.address || null,
        postalCode: typedInput.postalCode || null,
        city: typedInput.city || null,
        country: typedInput.country || null,
        phone: typedInput.phone || null,
        fax: typedInput.fax || null,
        email: typedInput.email || null,
        website: typedInput.website || null,
        sector: typedInput.sector || null,
        rating: typedInput.rating || 0,
        description: typedInput.description || null,
      };

      return await model.update({
        where: { id: entityId },
        data: updateData,
      });
    }

    // For supplier entity
    if (entityType === "supplier") {
      const typedInput = input as SupplierFormDataTyped;
      const updateData = {
        name: typedInput.name,
        nationality: typedInput.nationality || null,
        legalForm: typedInput.legalForm || null,
        ...(photoUrl && { logo: photoUrl }),
        siret: typedInput.siret || null,
        vatNumber: typedInput.vatNumber || null,
        rcs: typedInput.rcs || null,
        apeCode: typedInput.apeCode || null,
        capital: typedInput.capital || null,
        foundingDate: typedInput.foundingDate
          ? new Date(typedInput.foundingDate)
          : null,
        address: typedInput.address || null,
        postalCode: typedInput.postalCode || null,
        city: typedInput.city || null,
        country: typedInput.country || null,
        phone: typedInput.phone || null,
        fax: typedInput.fax || null,
        email: typedInput.email || null,
        website: typedInput.website || null,
        sector: typedInput.sector || null,
        rating: typedInput.rating || 0,
        description: typedInput.description || null,
        category: typedInput.category || null,
      };

      return await model.update({
        where: { id: entityId },
        data: updateData,
      });
    }

    throw new Error(`Update not implemented for entity type: ${entityType}`);
  }
}

// Export singleton instance
export const entityUpdateService = new EntityUpdateService();
