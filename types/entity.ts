import { z } from "zod";
import {
  SecondaryAddress,
  PayerLink,
  Document,
  PrismaClient,
} from "@prisma/client";
import {
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddress as SecondaryAddressTyped,
} from "./client";

// Entity type - now supports client, company, employee, and supplier
export type EntityType = "client" | "company" | "employee" | "supplier";

// Base entity interface that all entities must implement
export interface BaseEntity {
  id: string;
  reference: string;
  organizationId: string;
  createdAt: Date;
  photo?: string | null;
}

// Entity with relations
export interface EntityWithRelations extends BaseEntity {
  documents?: Document[];
  secondaryAddresses?: SecondaryAddress[];
  linkedEntities?: PayerLink[];
}

// Form data types for entities
export interface BaseEntityFormData {
  id?: string;
  photo?: File | string | null;
  documents?: Document[];
  secondaryAddresses?: SecondaryAddressTyped[];
}

// Generic entity form data - using ClientFormData as base for backward compatibility
// TODO: Refactor to properly support polymorphic types
export type EntityFormData = ClientFormData;
export type LinkedEntityFormData = LinkedClientFormData;

// Entity configuration interface
export interface EntityConfig {
  entityType: EntityType;
  tableName: string;
  referencePrefix: string;
  features: {
    hasLinkedEntities: boolean;
    hasSecondaryAddresses: boolean;
    hasDocuments: boolean;
    hasPhoto: boolean;
    hasRating?: boolean;
    hasCommercialTracking?: boolean;
  };
  validation: {
    mainSchema: z.ZodSchema;
    linkedSchema?: z.ZodSchema;
    secondaryAddressSchema?: z.ZodSchema;
  };
}

// Entity operation result types
export interface EntityOperationResult<T = BaseEntity> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

// Search parameters for entities
export interface EntitySearchParams {
  query?: string;
  organizationId: string;
  filters?: Record<string, string | number | boolean | Date | null>;
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDirection?: "asc" | "desc";
}

// Entity reference generation values
export interface EntityReferenceValues {
  prefix: string;
  startNumber: number;
  familyNumber: number;
  fetishNumber: number;
  year: number;
}

// Linked entity processing result
export interface LinkedEntityResult {
  id: string;
  dbId?: string;
  isNew: boolean;
}

// Secondary address data types for Prisma operations
export type SecondaryAddressCreateData = {
  address: string;
  postalCode: string;
  city: string;
  country: string;
  email?: string;
  phone?: string;
  fax?: string;
  officePhone?: string;
  clientId?: string;
  companyId?: string;
  supplierId?: string;
  // Add other possible entity relation fields as we extend to other entities
};

export type SecondaryAddressUpdateData = Omit<
  SecondaryAddressCreateData,
  "clientId"
>;

// Document upload parameters
export interface EntityDocumentParams {
  documentFiles: (File | string)[];
  documentsToDelete?: string[];
  entityId: string;
  entityType: EntityType;
  createdBy: string;
  prisma: PrismaClient;
}

// Photo upload parameters
export interface EntityPhotoParams {
  photoFile: File | string;
  entityId: string;
  entityType: EntityType;
  createdBy: string;
  prisma?: PrismaClient;
}

// Address management parameters
export interface EntityAddressParams {
  entityId: string;
  addresses: SecondaryAddressTyped[];
  addressesToDelete?: string[];
  prisma: PrismaClient;
}

// Factory method return type
export interface EntityModel {
  findUnique: (args: object) => Promise<BaseEntity | null>;
  findFirst: (args: object) => Promise<BaseEntity | null>;
  findMany: (args: object) => Promise<BaseEntity[]>;
  create: (args: object) => Promise<BaseEntity>;
  update: (args: object) => Promise<BaseEntity>;
  delete: (args: object) => Promise<BaseEntity>;
  upsert: (args: object) => Promise<BaseEntity>;
  deleteMany: (args: object) => Promise<{ count: number }>;
  createMany: (args: object) => Promise<{ count: number }>;
}

// Extended form data for update operations
export interface EntityFormDataExtended extends EntityFormData {
  photoFile?: File | null;
  documentFiles?: (File | string)[];
  documentsToDelete?: string[];
  secondaryAddressesToDelete?: string[];
}

// Form data parsing result
export interface EntityFormDataParsed extends EntityFormData {
  secondaryAddressesToDelete?: string[];
  photoFile: File | null;
  documentFiles: (File | string)[];
  documentsToDelete: string[];
}
