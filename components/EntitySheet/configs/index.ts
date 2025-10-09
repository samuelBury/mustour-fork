/**
 * Central export for all entity configurations
 * This makes it easy to import configurations and add new entity types
 */

export { clientConfig } from "./clientConfig";
export { companyConfig } from "./companyConfig";
export { supplierConfig } from "./supplierConfig";

export type {
  EntityType,
  EntitySheetConfig,
  FieldConfig,
  SectionConfig,
  EntityFormData,
  EntitySheetProps
} from "./types";

/**
 * Get configuration by entity type
 * This helper function makes it easy to dynamically load configurations
 */
export const getConfigByType = async (entityType: string) => {
  switch (entityType) {
    case "client":
      const { clientConfig } = await import("./clientConfig");
      return clientConfig;
    case "company":
      const { companyConfig } = await import("./companyConfig");
      return companyConfig;
    case "supplier":
      const { supplierConfig } = await import("./supplierConfig");
      return supplierConfig;
    default:
      throw new Error(`Unknown entity type: ${entityType}`);
  }
};