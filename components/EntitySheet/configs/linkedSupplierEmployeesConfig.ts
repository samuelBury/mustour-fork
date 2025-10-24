import { LinkedEntitiesConfig } from "./commonTypes";
import { SupplierFormData } from "./supplierConfig";
import { linkedEmployeeSchema } from "@/types/company"; // Réutilisation du même schéma

/**
 * Configuration pour la liste des employés du fournisseur
 * Utilisation du composant générique LinkedEntitiesList
 * avec une configuration spécifique pour les employés du fournisseur
 * Note: Le type générique est SupplierFormData car c'est le Supplier qui contient employeeCompanies
 */
export const linkedSupplierEmployeesConfig: LinkedEntitiesConfig<SupplierFormData> = {
  // Identifiants de l'entité
  entityType: "supplier",
  entityLabel: "employé",
  entityLabelPlural: "employés",
  relationshipLabel: "Poste",

  // Configuration API
  duplicateCheckEndpoint: null, // Pas de détection de doublons pour le moment
  relationTypesEndpoint: "/api/employee-departments",

  // Visibilité des sections
  showPersonalInfo: true, // Afficher PersonalInformation (civility, firstName, lastName)
  showContactInfo: true, // Afficher ContactInformation (email, phone, mobile)
  showRelationship: false, // Afficher le champ position/department
  showPhoto: true, // Afficher la gestion de photo

  // Mapping de champs pour react-hook-form
  fieldArrayName: "employeeCompanies",

  // Champs utilisés pour la détection de doublons (requis par LinkedEntitiesList)
  duplicateCheckFields: ["firstName", "lastName", "email"],

  // Schéma de validation Zod pour les employés
  validationSchema: linkedEmployeeSchema,

  // Configuration de l'admin
  adminSettingsUrl: "/admin/employee-departments",
  showAdminSettings: false,
};