import {
  PrismaClient,
  Client,
  Company,
  Supplier,
  Prisma,
} from "@prisma/client";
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

interface CompanyData extends EntityFormData {
  name: string;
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
}

interface SupplierData extends CompanyData {
  category?: string;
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

  if (entityType === "company") {
    const companyData = data as CompanyData;
    const whereClause = {
      name: companyData.name,
      siret: companyData.siret,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };
    const existing = await db.company.findFirst({ where: whereClause });
    return !!existing;
  }

  if (entityType === "supplier") {
    const supplierData = data as SupplierData;
    const whereClause = {
      name: supplierData.name,
      siret: supplierData.siret,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };
    const existing = await db.supplier.findFirst({ where: whereClause });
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
}): Promise<Client | Company | Supplier> {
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

  if (entityType === "company") {
    const companyData = input as CompanyData;

    // Create company with retry for unique constraint
    let retryCount = 0;
    const maxRetries = 5;

    while (retryCount < maxRetries) {
      try {
        // Format reference: SOC-YYYY-NNNNN
        const adjustedNumber = mainEntityReference.startNumber + retryCount;
        const reference = `${mainEntityReference.prefix}-${
          mainEntityReference.year
        }-${adjustedNumber.toString().padStart(5, "0")}`;

        return await prisma.company.create({
          data: {
            reference,
            name: companyData.name,
            nationality: companyData.nationality || null,
            legalForm: companyData.legalForm || null,
            // Logo will be handled separately via file upload
            siret: companyData.siret || null,
            vatNumber: companyData.vatNumber || null,
            rcs: companyData.rcs || null,
            apeCode: companyData.apeCode || null,
            capital: companyData.capital || null,
            foundingDate: companyData.foundingDate
              ? new Date(companyData.foundingDate)
              : null,
            address: companyData.address || null,
            postalCode: companyData.postalCode || null,
            city: companyData.city || null,
            country: companyData.country || null,
            phone: companyData.phone || null,
            fax: companyData.fax || null,
            email: companyData.email || null,
            website: companyData.website || null,
            sector: companyData.sector || null,
            rating: companyData.rating || 0,
            description: companyData.description || null,
            organizationId,
          },
        });
      } catch (error: any) {
        if (error.code === "P2002" && retryCount < maxRetries - 1) {
          // Unique constraint violation, retry with next number
          retryCount++;
        } else {
          throw error; // Re-throw if not a unique constraint or max retries reached
        }
      }
    }

    throw new Error(`Failed to create company after ${maxRetries} retries`);
  }

  if (entityType === "supplier") {
    const supplierData = input as SupplierData;

    // Create supplier with retry for unique constraint
    let retryCount = 0;
    const maxRetries = 5;

    while (retryCount < maxRetries) {
      try {
        // Format reference: FRN-YYYY-NNNNN
        const adjustedNumber = mainEntityReference.startNumber + retryCount;
        const reference = `${mainEntityReference.prefix}-${
          mainEntityReference.year
        }-${adjustedNumber.toString().padStart(5, "0")}`;

        return await prisma.supplier.create({
          data: {
            reference,
            name: supplierData.name,
            nationality: supplierData.nationality || null,
            legalForm: supplierData.legalForm || null,
            // Logo will be handled separately via file upload
            siret: supplierData.siret || null,
            vatNumber: supplierData.vatNumber || null,
            rcs: supplierData.rcs || null,
            apeCode: supplierData.apeCode || null,
            capital: supplierData.capital || null,
            foundingDate: supplierData.foundingDate
              ? new Date(supplierData.foundingDate)
              : null,
            address: supplierData.address || null,
            postalCode: supplierData.postalCode || null,
            city: supplierData.city || null,
            country: supplierData.country || null,
            phone: supplierData.phone || null,
            fax: supplierData.fax || null,
            email: supplierData.email || null,
            website: supplierData.website || null,
            sector: supplierData.sector || null,
            rating: supplierData.rating || 0,
            description: supplierData.description || null,
            category: supplierData.category || null,
            organizationId,
          },
        });
      } catch (error: any) {
        if (error.code === "P2002" && retryCount < maxRetries - 1) {
          // Unique constraint violation, retry with next number
          retryCount++;
        } else {
          throw error; // Re-throw if not a unique constraint or max retries reached
        }
      }
    }

    throw new Error(`Failed to create supplier after ${maxRetries} retries`);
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
        companyId: entityType === "company" ? entityId : undefined,
        supplierId: entityType === "supplier" ? entityId : undefined,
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
          company:
            entityType === "company"
              ? { connect: { id: entityId } }
              : undefined,
          supplier:
            entityType === "supplier"
              ? { connect: { id: entityId } }
              : undefined,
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

/**
 * Create employees for a company or supplier
 */
export async function createEmployees({
  companyId,
  supplierId,
  employees,
  organizationId,
  prisma,
}: {
  companyId?: string;
  supplierId?: string;
  employees: EmployeeFormData[];
  organizationId: string;
  prisma: PrismaClient;
}): Promise<void> {
  if (!employees || employees.length === 0) return;

  // Get the last employee reference for this organization
  const lastEmployee = await prisma.employee.findFirst({
    where: { organizationId },
    orderBy: { reference: "desc" },
  });

  let nextNumber = 1;
  if (lastEmployee) {
    // Extract the number from reference (EMP-2024-00001 -> 1)
    const parts = lastEmployee.reference.split("-");
    if (parts.length === 3) {
      const lastNum = parseInt(parts[2], 10);
      if (!isNaN(lastNum)) {
        nextNumber = lastNum + 1;
      }
    }
  }

  const currentYear = new Date().getFullYear();

  await Promise.all(
    employees.map(async (employee, index) => {
      let employeeNumber = nextNumber + index;
      let reference = `EMP-${currentYear}-${employeeNumber
        .toString()
        .padStart(5, "0")}`;

      // Create employee with retry for unique constraint
      let createdEmployee;
      let retryCount = 0;
      const maxRetries = 5;

      while (retryCount < maxRetries) {
        try {
          createdEmployee = await prisma.employee.create({
            data: {
              reference,
              firstName: employee.firstName,
              lastName: employee.lastName,
              civility: employee.civility || null,
              birthDate: employee.birthDate
                ? new Date(employee.birthDate)
                : null,
              birthPlace: employee.birthPlace || null,
              nationality: employee.nationality || null,
              profession: employee.profession || null,
              email: employee.email || null,
              phone: employee.phone || null,
              mobile: employee.mobile || null,
              officePhone: employee.officePhone || null,
              fax: employee.fax || null,
              extension: employee.extension || null,
              rating: employee.rating || 0,
              info: employee.info || null,
              organizationId,
            },
          });
          break; // Success, exit retry loop
        } catch (error: any) {
          if (error.code === "P2002" && retryCount < maxRetries - 1) {
            // Unique constraint violation, retry with next number
            retryCount++;
            employeeNumber = nextNumber + employees.length + retryCount;
            reference = `EMP-${currentYear}-${employeeNumber
              .toString()
              .padStart(5, "0")}`;
          } else {
            throw error; // Re-throw if not a unique constraint or max retries reached
          }
        }
      }

      if (!createdEmployee) {
        throw new Error(
          `Failed to create employee after ${maxRetries} retries`
        );
      }

      // Create EmployeeCompany relation
      await prisma.employeeCompany.create({
        data: {
          employeeId: createdEmployee.id,
          companyId: companyId || undefined,
          supplierId: supplierId || undefined,
          position: employee.position || null,
          department: employee.departement || null,
          startDate: employee.startDate
            ? new Date(employee.startDate)
            : new Date(),
          endDate: employee.endDate ? new Date(employee.endDate) : null,
          isActive: employee.isActive ?? true,
          isResponsable: employee.isResponsable ?? false,
        },
      });

      // Handle photo upload if provided
      if (employee.photoFile) {
        const photoUrl = await deleteAndUploadPhoto({
          photoFile: employee.photoFile,
          entityId: createdEmployee.id,
          entityType: "employee" as EntityType,
          createdBy: organizationId,
          prisma,
        });

        if (photoUrl) {
          await prisma.employee.update({
            where: { id: createdEmployee.id },
            data: { photo: photoUrl },
          });
        }
      }

      // Handle document uploads if provided
      if (employee.documentFiles && employee.documentFiles.length > 0) {
        await deleteAndUploadDocuments({
          documentFiles: employee.documentFiles,
          documentsToDelete: employee.documentsToDelete,
          entityId: createdEmployee.id,
          entityType: "employee" as EntityType,
          createdBy: organizationId,
          prisma,
        });
      }
    })
  );
}

/**
 * Update employees for a company or supplier
 * Gère intelligemment les créations, mises à jour et suppressions
 */
export async function updateEmployees({
  companyId,
  supplierId,
  employees,
  organizationId,
  prisma,
}: {
  companyId?: string;
  supplierId?: string;
  employees: EmployeeFormData[];
  organizationId: string;
  prisma: PrismaClient;
}): Promise<void> {
  if (!employees || employees.length === 0) {
    // Si la liste est vide, supprimer toutes les relations
    await prisma.employeeCompany.deleteMany({
      where: companyId ? { companyId } : { supplierId },
    });
    return;
  }

  // Récupérer les relations existantes
  const existingRelations = await prisma.employeeCompany.findMany({
    where: companyId ? { companyId } : { supplierId },
    select: { employeeId: true },
  });
  const existingEmployeeIds = existingRelations.map((r) => r.employeeId);

  // Générer la référence de base pour les nouveaux employés
  const lastEmployee = await prisma.employee.findFirst({
    where: { organizationId },
    orderBy: { reference: "desc" },
  });

  let nextNumber = 1;
  if (lastEmployee) {
    const parts = lastEmployee.reference.split("-");
    if (parts.length === 3) {
      const lastNum = parseInt(parts[2], 10);
      if (!isNaN(lastNum)) {
        nextNumber = lastNum + 1;
      }
    }
  }

  const currentYear = new Date().getFullYear();
  let newEmployeeCounter = 0;

  // Traiter chaque employé
  const processedEmployeeIds: string[] = [];

  await Promise.all(
    employees.map(async (emp) => {
      // Vérifier que ce n'est pas un ID temporaire (utiliser dbId qui contient l'ID de la base de données)
      if (emp.dbId && !emp.dbId.startsWith("temp_")) {
        // EMPLOYÉ EXISTANT - UPDATE
        processedEmployeeIds.push(emp.dbId);

        // Extraire les champs qui vont dans Employee vs EmployeeCompany
        // Exclure photo et documents qui ne sont pas des champs Prisma valides
        const {
          id,
          position,
          departement,
          startDate,
          endDate,
          isActive,
          isResponsable,
          photoFile,
          documentFiles,
          documentsToDelete,
          photo,
          documents,
          dbId,
          ...employeeData
        } = emp;

        // Update Employee et EmployeeCompany en parallèle
        await Promise.all([
          // Update Employee (SANS toucher à reference ni organizationId)
          prisma.employee.update({
            where: { id: dbId || id },
            data: {
              firstName: employeeData.firstName,
              lastName: employeeData.lastName,
              civility: employeeData.civility || null,
              birthDate: employeeData.birthDate
                ? new Date(employeeData.birthDate)
                : null,
              birthPlace: employeeData.birthPlace || null,
              nationality: employeeData.nationality || null,
              profession: employeeData.profession || null,
              email: employeeData.email || null,
              phone: employeeData.phone || null,
              mobile: employeeData.mobile || null,
              officePhone: employeeData.officePhone || null,
              fax: employeeData.fax || null,
              extension: employeeData.extension || null,
              rating: employeeData.rating ?? 0,
              info: employeeData.info || null,
            },
          }),

          // Update EmployeeCompany
          prisma.employeeCompany.updateMany({
            where: companyId
              ? {
                  companyId,
                  employeeId: dbId || id,
                }
              : {
                  supplierId,
                  employeeId: dbId || id,
                },
            data: {
              position: position || null,
              department: departement || null,
              startDate: startDate ? new Date(startDate) : null,
              endDate: endDate ? new Date(endDate) : null,
              isActive: isActive ?? true,
              isResponsable: isResponsable ?? false,
            },
          }),
        ]);

        console.log("employee", emp);
        // Handle photo upload/update if provided
        if (photoFile) {
          const photoUrl = await deleteAndUploadPhoto({
            photoFile,
            entityId: dbId || id,
            entityType: "employee" as EntityType,
            createdBy: organizationId,
            prisma,
          });

          if (photoUrl) {
            await prisma.employee.update({
              where: { id: dbId || id },
              data: { photo: photoUrl },
            });
          }
        }

        // Handle document uploads if provided
        if (documentFiles && documentFiles.length > 0) {
          await deleteAndUploadDocuments({
            documentFiles,
            documentsToDelete,
            entityId: dbId || id,
            entityType: "employee" as EntityType,
            createdBy: organizationId,
            prisma,
          });
        }
      } else {
        // NOUVEL EMPLOYÉ - CREATE
        const employeeNumber = nextNumber + newEmployeeCounter;
        const reference = `EMP-${currentYear}-${employeeNumber
          .toString()
          .padStart(5, "0")}`;
        newEmployeeCounter++;

        // Extraire les champs qui vont dans Employee vs EmployeeCompany
        // Exclure photo et documents qui ne sont pas des champs Prisma valides
        const {
          id,
          position,
          departement,
          startDate,
          endDate,
          isActive,
          isResponsable,
          photoFile,
          documentFiles,
          documentsToDelete,
          photo,
          documents,
          ...employeeData
        } = emp;

        const newEmployee = await prisma.employee.create({
          data: {
            reference,
            organizationId,
            firstName: employeeData.firstName,
            lastName: employeeData.lastName,
            civility: employeeData.civility || null,
            birthDate: employeeData.birthDate
              ? new Date(employeeData.birthDate)
              : null,
            birthPlace: employeeData.birthPlace || null,
            nationality: employeeData.nationality || null,
            profession: employeeData.profession || null,
            email: employeeData.email || null,
            phone: employeeData.phone || null,
            mobile: employeeData.mobile || null,
            officePhone: employeeData.officePhone || null,
            fax: employeeData.fax || null,
            extension: employeeData.extension || null,
            rating: employeeData.rating ?? 0,
            info: employeeData.info || null,
          },
        });

        processedEmployeeIds.push(newEmployee.id);

        // Créer la relation EmployeeCompany
        await prisma.employeeCompany.create({
          data: {
            employeeId: newEmployee.id,
            companyId: companyId || undefined,
            supplierId: supplierId || undefined,
            position: position || null,
            department: departement || null,
            startDate: startDate ? new Date(startDate) : new Date(),
            endDate: endDate ? new Date(endDate) : null,
            isActive: isActive ?? true,
            isResponsable: isResponsable ?? false,
          },
        });

        // Handle photo upload if provided
        if (photoFile) {
          const photoUrl = await deleteAndUploadPhoto({
            photoFile,
            entityId: newEmployee.id,
            entityType: "employee" as EntityType,
            createdBy: organizationId,
            prisma,
          });

          if (photoUrl) {
            await prisma.employee.update({
              where: { id: newEmployee.id },
              data: { photo: photoUrl },
            });
          }
        }

        // Handle document uploads if provided
        if (documentFiles && documentFiles.length > 0) {
          await deleteAndUploadDocuments({
            documentFiles,
            documentsToDelete,
            entityId: newEmployee.id,
            entityType: "employee" as EntityType,
            createdBy: organizationId,
            prisma,
          });
        }
      }
    })
  );

  // Marquer comme inactifs les employés qui ne sont plus dans la liste
  const employeeIdsToDeactivate = existingEmployeeIds.filter(
    (id) => !processedEmployeeIds.includes(id)
  );

  if (employeeIdsToDeactivate.length > 0) {
    await prisma.employeeCompany.updateMany({
      where: companyId
        ? {
            companyId,
            employeeId: {
              in: employeeIdsToDeactivate,
            },
          }
        : {
            supplierId,
            employeeId: {
              in: employeeIdsToDeactivate,
            },
          },
      data: {
        isActive: false,
        endDate: new Date(), // Marquer la date de fin
      },
    });
  }
}

// Employee form data interface
interface EmployeeFormData {
  id?: string;
  dbId?: string;
  firstName: string;
  lastName: string;
  civility?: string;
  birthDate?: string | Date;
  birthPlace?: string;
  nationality?: string;
  profession?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  officePhone?: string;
  fax?: string;
  extension?: string;
  rating?: number;
  position?: string;
  departement?: string;
  photo?: string;
  documents?: string[];
  info?: string;
  photoFile?: File;
  documentFiles?: File[];
  documentsToDelete?: string[];
  startDate?: string | Date;
  endDate?: string | Date;
  isActive?: boolean;
  isResponsable?: boolean;
}
