import { TO_DELETE } from "@/app/constants/client";
import { EntityType, EntityFormDataParsed } from "@/types/entity";
import { LinkedClientFormData, SecondaryAddress } from "@/types/client";
import { DocumentData } from "@/types";

/**
 * Generic form data parser for entity operations
 * Converts FormData to typed objects for any entity type
 */

/**
 * Parse form data for entity operations
 */
export async function parseEntityFormData(
  request: Request,
  entityType: EntityType
): Promise<EntityFormDataParsed> {
  const input = await request.formData();
  // Parse common fields
  const documents = input.getAll("documents");
  const documentsToDelete = JSON.parse(
    input.get("documentsToDelete")?.toString() || "[]"
  );

  // Parse linked entities data
  const linkedEntitiesData = JSON.parse(
    input.get("linkedClients")?.toString() || "[]"
  );
  const linkedEntitiesFiles = input.getAll("linkedClientsFiles");

  // Process linked entities with their files
  const linkedEntities = processLinkedEntitiesWithFiles(
    linkedEntitiesData,
    linkedEntitiesFiles,
    input,
    `${entityType}Photo`
  );

  // Parse secondary addresses
  const secondaryAddresses: SecondaryAddress[] = JSON.parse(
    input.get("secondaryAddresses")?.toString() || "[]"
  );

  const secondaryAddressesToDelete = JSON.parse(
    input.get("secondaryAddressesToDelete")?.toString() || "[]"
  );

  // Get photo/logo file based on entity type
  const photoFile =
    entityType === "company" || entityType === "supplier"
      ? (input.get("logo") as File | null)
      : (input.get("photo") as File | null);

  // Parse entity-specific fields based on type
  const entityData = parseEntitySpecificFields(input, entityType);

  return {
    ...entityData,
    linkedClients: linkedEntities,
    secondaryAddresses,
    secondaryAddressesToDelete,
    photoFile,
    documentFiles: documents as (File | string)[],
    documentsToDelete,
  };
}

/**
 * Generic function to process linked entities (clients, employees, etc.) with their files
 * @param entitiesData Array of entities data from JSON
 * @param entitiesFiles Array of all files for these entities
 * @param input FormData to extract individual photos
 * @param photoPrefix Prefix for photo field names
 */
function processLinkedEntitiesWithFiles(
  entitiesData: Array<Record<string, unknown>>,
  entitiesFiles: FormDataEntryValue[],
  input: FormData,
  photoPrefix: string
): Array<Record<string, unknown>> {
  return entitiesData.map((entity: Record<string, unknown>) => {
    // Get the photo specific to this entity
    const entityPhoto = input.get(`${photoPrefix}_${entity.id}`);

    // Process documents for this entity
    const entityDocs =
      (entity.documents as DocumentData[])?.map((doc) => {
        if (doc.url?.startsWith("blob:")) {
          const file = entitiesFiles.find(
            (f): f is File =>
              f instanceof File && f.name === doc.name && f.size === doc.size
          );
          if (file) {
            return {
              ...doc,
              file,
            };
          }
        }
        return doc;
      }) || [];

    // Return entity with processed files
    return {
      ...entity,
      photoFile: entityPhoto instanceof File ? entityPhoto : undefined,
      documentFiles: entityDocs
        .filter((doc: any) => doc.file)
        .map((doc: any) => doc.file),
      documents: entityDocs,
      photo: entityPhoto instanceof File ? entityPhoto : entity.photo,
    };
  });
}

/**
 * Process linked entities data with their associated files (legacy wrapper for backward compatibility)
 * @deprecated Use processLinkedEntitiesWithFiles instead
 */
function processLinkedEntitiesData(
  linkedEntitiesData: LinkedClientFormData[],
  linkedEntitiesFiles: FormDataEntryValue[],
  input: FormData
): LinkedClientFormData[] {
  // Use the generic function with linkedClient-specific prefix
  return processLinkedEntitiesWithFiles(
    linkedEntitiesData as Array<Record<string, unknown>>,
    linkedEntitiesFiles,
    input,
    "linkedClientPhoto"
  ) as LinkedClientFormData[];
}

/**
 * Parse entity-specific fields based on entity type
 */
function parseEntitySpecificFields(
  input: FormData,
  entityType: EntityType
): Record<string, unknown> {
  if (entityType === "client") {
    return parseClientFields(input);
  }

  if (entityType === "company") {
    return parseCompanyFields(input);
  }

  if (entityType === "supplier") {
    return parseSupplierFields(input);
  }

  // Future entity types will be handled here
  throw new Error(
    `Form data parsing not implemented for entity type: ${entityType}`
  );
}

/**
 * Parse client-specific fields
 */
function parseClientFields(input: FormData): Record<string, unknown> {
  return {
    firstName: input.get("firstName")?.toString() || "",
    lastName: input.get("lastName")?.toString() || "",
    civility: input.get("civility")?.toString() || "",
    birthDate: input.get("birthDate")?.toString(),
    birthPlace: input.get("birthPlace")?.toString() || "",
    nationality: input.get("nationality")?.toString() || "",
    profession: input.get("profession")?.toString() || "",
    rating: Number(input.get("rating")?.toString() || "0"),
    address: input.get("address")?.toString() || "",
    postalCode: input.get("postalCode")?.toString() || "",
    city: input.get("city")?.toString() || "",
    country: input.get("country")?.toString() || "",
    info: input.get("info")?.toString() || "",
    phone: input.get("phone")?.toString() || "",
    homePhone: input.get("homePhone")?.toString() || "",
    officePhone: input.get("officePhone")?.toString() || "",
    email: input.get("email")?.toString() || "",
  };
}

/**
 * Parse company-specific fields
 */
function parseCompanyFields(input: FormData): Record<string, unknown> {
  // Parse employee companies data if present
  const employeeCompaniesData = input.get("employeeCompanies")?.toString();
  const employeeCompaniesRaw = employeeCompaniesData
    ? JSON.parse(employeeCompaniesData)
    : [];

  // Get all employee files
  const employeesFiles = input.getAll("employeesFiles");

  // Process employees with their files using the generic function
  // Note: Le responsable est déjà inclus dans employeeCompaniesRaw avec isResponsable: true
  // grâce à la logique dans useEntityForm.ts
  const employeeCompanies = processLinkedEntitiesWithFiles(
    employeeCompaniesRaw,
    employeesFiles,
    input,
    "employeePhoto"
  );

  return {
    // Basic information
    name: input.get("name")?.toString() || "",
    legalForm: input.get("legalForm")?.toString() || "",
    // Note: logo is handled separately as photoFile

    // Legal information
    siret: input.get("siret")?.toString() || "",
    vatNumber: input.get("vatNumber")?.toString() || "",
    rcs: input.get("rcs")?.toString() || "",
    apeCode: input.get("apeCode")?.toString() || "",
    capital: input.get("capital")?.toString()
      ? Number(input.get("capital")?.toString())
      : undefined,
    foundingDate: input.get("foundingDate")?.toString() || undefined,
    nationality: input.get("nationality")?.toString() || "",

    // Additional information
    sector: input.get("sector")?.toString() || "",
    rating: Number(input.get("rating")?.toString() || "0"),
    description: input.get("description")?.toString() || "",
    website: input.get("website")?.toString() || "",

    // Contact information
    address: input.get("address")?.toString() || "",
    postalCode: input.get("postalCode")?.toString() || "",
    city: input.get("city")?.toString() || "",
    country: input.get("country")?.toString() || "",
    phone: input.get("phone")?.toString() || "",
    fax: input.get("fax")?.toString() || "",
    email: input.get("email")?.toString() || "",

    // Employees (linked entities for company)
    employees: employeeCompanies,
  };
}

/**
 * Parse supplier-specific fields
 */
function parseSupplierFields(input: FormData): Record<string, unknown> {
  // Get all company fields
  const companyFields = parseCompanyFields(input);

  // Add supplier-specific field (category)
  return {
    ...companyFields,
    category: input.get("category")?.toString() || "",
  };
}

/**
 * Validate form data against entity schema
 */
export function validateEntityFormData(
  data: EntityFormDataParsed,
  entityType: EntityType
): { isValid: boolean; errors?: Record<string, string> } {
  // For now, basic validation
  // In the future, this will use Zod schemas from entityFactory

  if (entityType === "client") {
    const errors: Record<string, string> = {};

    if (!data.firstName) {
      errors.firstName = "Le prénom est requis";
    }
    if (!data.lastName) {
      errors.lastName = "Le nom est requis";
    }
    if (!data.address) {
      errors.address = "L'adresse est requise";
    }
    if (!data.postalCode) {
      errors.postalCode = "Le code postal est requis";
    }
    if (!data.city) {
      errors.city = "La ville est requise";
    }
    if (!data.country) {
      errors.country = "Le pays est requis";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors: Object.keys(errors).length > 0 ? errors : undefined,
    };
  }

  return { isValid: true };
}

/**
 * Transform form data before saving to database
 */
export function transformEntityFormData(
  data: EntityFormDataParsed,
  entityType: EntityType
): EntityFormDataParsed {
  // Apply transformations based on entity type
  if (entityType === "client") {
    return {
      ...data,
      // Convert strings to lowercase and trim
      firstName:
        typeof data.firstName === "string"
          ? data.firstName.toLowerCase().trim()
          : data.firstName,
      lastName:
        typeof data.lastName === "string"
          ? data.lastName.toLowerCase().trim()
          : data.lastName,
      city:
        typeof data.city === "string"
          ? data.city.toLowerCase().trim()
          : data.city,
      // Ensure rating is a number
      rating:
        typeof data.rating === "number"
          ? data.rating
          : Number(data.rating) || 0,
    };
  }

  return data;
}

/**
 * Extract unique identifiers for duplicate checking
 */
export function extractUniqueIdentifiers(
  data: EntityFormDataParsed,
  entityType: EntityType
): Record<string, unknown> {
  if (entityType === "client") {
    return {
      firstName: data.firstName,
      lastName: data.lastName,
      address: data.address,
      postalCode: data.postalCode,
      city: data.city,
      country: data.country,
    };
  }

  throw new Error(
    `Unique identifiers not defined for entity type: ${entityType}`
  );
}
