import { EntityType } from "./types";

/**
 * Configuration des champs pour PersonalInformation/ContactInformation selon le type d'entité
 * Respecte le principe Open/Closed et évite la duplication de code
 */

export interface EntityFieldConfig {
  entityType: EntityType;
  personalFields: {
    showCivility: boolean;
    showFirstName: boolean;
    showLastName: boolean;
    showBirthDate: boolean;
    showBirthPlace: boolean;
    showNationality: boolean;
    showProfession: boolean;
    showRating: boolean;
    showInfo: boolean;
    showCompany: boolean;
    showPhoto: boolean;
    showDocuments: boolean;
    showButtons: boolean; // Historique, Paiements, etc.
    // Labels personnalisés
    lastNameLabel?: string;
    firstNameLabel?: string;
    birthDateLabel?: string;
    infoLabel?: string;
  };
  contactFields: {
    showHomePhone: boolean;
    showOfficePhone: boolean;
    showMobile: boolean;
    showFax: boolean;
    showWebsite: boolean;
    // Labels personnalisés
    addressLabel?: string;
    phoneLabel?: string;
    emailLabel?: string;
  };
}

export const entityFieldsConfigs: Record<EntityType, EntityFieldConfig> = {
  client: {
    entityType: "client",
    personalFields: {
      showCivility: true,
      showFirstName: true,
      showLastName: true,
      showBirthDate: true,
      showBirthPlace: true,
      showNationality: true,
      showProfession: true,
      showRating: true,
      showInfo: true,
      showCompany: true,
      showPhoto: true,
      showDocuments: true,
      showButtons: true,
    },
    contactFields: {
      showHomePhone: true,
      showOfficePhone: true,
      showMobile: false,
      showFax: false,
      showWebsite: false,
    },
  },
  company: {
    entityType: "company",
    personalFields: {
      showCivility: false,
      showFirstName: false,
      showLastName: false,
      showBirthDate: false,
      showBirthPlace: false,
      showNationality: false,
      showProfession: false,
      showRating: true,
      showInfo: true,
      showCompany: false, // Les sociétés n'ont pas de lien vers d'autres sociétés
      showPhoto: true, // Logo
      showDocuments: true,
      showButtons: false,
      lastNameLabel: "Raison sociale",
      birthDateLabel: "Date de création",
      infoLabel: "Description",
    },
    contactFields: {
      showHomePhone: false,
      showOfficePhone: true,
      showMobile: false,
      showFax: true,
      showWebsite: true,
      addressLabel: "Siège social",
      phoneLabel: "Téléphone principal",
    },
  },
  supplier: {
    entityType: "supplier",
    personalFields: {
      showCivility: false,
      showFirstName: false,
      showLastName: false,
      showBirthDate: false,
      showBirthPlace: false,
      showNationality: false,
      showProfession: false,
      showRating: true,
      showInfo: true,
      showCompany: false,
      showPhoto: true,
      showDocuments: true,
      showButtons: false,
      lastNameLabel: "Nom du fournisseur",
      infoLabel: "Notes",
    },
    contactFields: {
      showHomePhone: false,
      showOfficePhone: true,
      showMobile: true,
      showFax: true,
      showWebsite: true,
      phoneLabel: "Téléphone",
    },
  },
};

export function getEntityFieldConfig(entityType: EntityType): EntityFieldConfig {
  return entityFieldsConfigs[entityType];
}