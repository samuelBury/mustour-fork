import { LinkedEntitiesConfig } from "./commonTypes";
import { CompanyFormData } from "./companyConfig";
import { linkedEmployeeSchema } from "@/types/company";

/**
 * Configuration pour la liste des employés
 * Utilisation du composant générique LinkedEntitiesList
 * avec une configuration spécifique pour les employés
 * Note: Le type générique est CompanyFormData car c'est la Company qui contient employeeCompanies
 */
export const linkedEmployeesConfig: LinkedEntitiesConfig<CompanyFormData> = {
  // Identifiants de l'entité
  entityType: "company",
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
