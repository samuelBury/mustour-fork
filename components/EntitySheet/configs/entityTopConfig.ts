import { EntityType } from "./types";

/**
 * Configuration pour les composants Top et Search selon le type d'entité
 */

export interface EntityTopConfig {
  entityType: EntityType;
  title: string;
  icon: "user" | "building" | "truck"; // Type d'icône à afficher
  showReference: boolean;
  showFamilyNumber: boolean; // Seulement pour les clients
  showCreationDate: boolean;
  searchEndpoint: string;
  searchPlaceholder: string;
  detailPagePath: string; // ex: /dashboard/clients, /dashboard/companies
  formatSearchResult: (entity: Record<string, unknown>) => string;
  referenceFields: {
    prefix?: boolean;
    fetishNumber?: boolean;
    year?: boolean;
    startNumber?: boolean;
  };
}

export const entityTopConfigs: Record<EntityType, EntityTopConfig> = {
  client: {
    entityType: "client",
    title: "FICHE CLIENT INDIVIDUEL",
    icon: "user",
    showReference: true,
    showFamilyNumber: true,
    showCreationDate: true,
    searchEndpoint: "/api/client/search",
    searchPlaceholder: "Rechercher un client...",
    detailPagePath: "/dashboard/clients",
    formatSearchResult: (client) =>
      `${client.lastName} ${client.firstName} ${client.email || ""} ${client.phone || ""}`,
    referenceFields: {
      prefix: true,
      fetishNumber: true,
      year: true,
      startNumber: true,
    },
  },
  company: {
    entityType: "company",
    title: "FICHE SOCIÉTÉ",
    icon: "building",
    showReference: true,
    showFamilyNumber: false,
    showCreationDate: true,
    searchEndpoint: "/api/company/search",
    searchPlaceholder: "Rechercher une société...",
    detailPagePath: "/dashboard/companies",
    formatSearchResult: (company) =>
      `${company.name} ${company.siret || ""} ${company.email || ""} ${company.phone || ""}`,
    referenceFields: {
      prefix: true,
      fetishNumber: true,
      year: true,
      startNumber: true,
    },
  },
  supplier: {
    entityType: "supplier",
    title: "FICHE FOURNISSEUR",
    icon: "truck",
    showReference: true,
    showFamilyNumber: false,
    showCreationDate: true,
    searchEndpoint: "/api/supplier/search",
    searchPlaceholder: "Rechercher un fournisseur...",
    detailPagePath: "/dashboard/suppliers",
    formatSearchResult: (supplier) =>
      `${supplier.name} ${supplier.registrationNumber || ""} ${supplier.email || ""} ${supplier.phone || ""}`,
    referenceFields: {
      prefix: true,
      fetishNumber: true,
      year: true,
      startNumber: true,
    },
  },
};

export function getEntityTopConfig(entityType: EntityType): EntityTopConfig {
  return entityTopConfigs[entityType];
}