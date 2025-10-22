import { LinkedEntitiesConfig } from "./commonTypes";
import { ClientFormData, linkedClientSchema } from "@/types/client";

/**
 * Configuration pour la liste des clients adjoints
 * Exemple d'utilisation du composant générique LinkedEntitiesList
 * avec une configuration spécifique pour les clients
 */
export const linkedClientsConfig: LinkedEntitiesConfig<ClientFormData> = {
  // Identifiants de l'entité
  entityType: "client",
  entityLabel: "client adjoint",
  entityLabelPlural: "clients adjoints",
  relationshipLabel: "Type de relation",

  // Configuration API
  duplicateCheckEndpoint: "/api/client/check",
  relationTypesEndpoint: "/api/client-relation-types",

  // Visibilité des sections
  showPersonalInfo: true, // Afficher PersonalInformation (civility, firstName, etc.)
  showContactInfo: true, // Afficher ContactInformation (address, phone, etc.)
  showRelationship: true, // Afficher le champ relationship
  showPhoto: true, // Afficher la gestion de photo

  // Mapping de champs pour react-hook-form
  fieldArrayName: "linkedClients",

  // Champs utilisés pour la détection de doublons
  duplicateCheckFields: [
    "firstName",
    "lastName",
    "address",
    "postalCode",
    "city",
  ],

  // Schéma de validation Zod pour les clients adjoints
  validationSchema: linkedClientSchema,

  // Configuration de l'admin
  adminSettingsUrl: "/admin/client-relation-types",
  showAdminSettings: true,
};
