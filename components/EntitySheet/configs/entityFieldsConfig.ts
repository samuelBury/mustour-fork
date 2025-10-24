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
    showEmail?: boolean;
    showAddress?: boolean;
    showPostalCode?: boolean;
    showCity?: boolean;
    showCountry?: boolean;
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
      showEmail: true,
      showAddress: true,
      showPostalCode: true,
      showCity: true,
      showCountry: true,
    },
  },
  company: {
    entityType: "company",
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
      showCompany: false,
      showPhoto: true,
      showDocuments: true,
      showButtons: true,
      infoLabel: "Description",
    },
    contactFields: {
      showHomePhone: false,
      showOfficePhone: true,
      showMobile: true,
      showFax: true,
      showEmail: true,
      showWebsite: false,
      addressLabel: "Siège social",
      phoneLabel: "Téléphone principal",
    },
  },
  supplier: {
    entityType: "supplier",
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
      showCompany: false, // Pas de société parente pour un fournisseur
      showPhoto: true,
      showDocuments: true,
      showButtons: true,
      infoLabel: "Description",
    },
    contactFields: {
      showHomePhone: false,
      showOfficePhone: true,
      showMobile: true,
      showFax: true,
      showEmail: true,
      showWebsite: true, // Activé pour les fournisseurs
      addressLabel: "Siège social",
      phoneLabel: "Téléphone principal",
    },
  },
};

export function getEntityFieldConfig(
  entityType: EntityType
): EntityFieldConfig {
  return entityFieldsConfigs[entityType];
}
