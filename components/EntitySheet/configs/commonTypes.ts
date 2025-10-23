import { ReactNode } from "react";
import {
  Control,
  FieldErrors,
  UseFormSetValue,
  UseFormRegister,
  UseFormWatch,
} from "react-hook-form";
import { ZodSchema } from "zod";

/**
 * Configuration pour une liste d'entités liées (clients adjoints, contacts, etc.)
 * Suit le principe Open/Closed: ouvert à l'extension via config, fermé à la modification
 */
export interface LinkedEntitiesConfig<TFormData extends Record<string, unknown>> {
  // Identifiants de l'entité
  entityType: string; // "client" | "company" | "supplier"
  entityLabel: string; // "client adjoint" | "contact" | "fournisseur lié"
  entityLabelPlural: string; // "clients adjoints" | "contacts" | "fournisseurs liés"
  relationshipLabel: string; // "Type de relation" | "Fonction" | "Catégorie"

  // Configuration API
  duplicateCheckEndpoint?: string; // "/api/client/check" | "/api/contact/check"
  relationTypesEndpoint?: string; // "/api/client-relation-types" | "/api/contact-types"

  // Visibilité des sections
  showPersonalInfo: boolean; // Afficher la section PersonalInformation
  showContactInfo: boolean; // Afficher la section ContactInformation
  showRelationship: boolean; // Afficher le champ relationship
  showPhoto: boolean; // Afficher la gestion de photo

  // Mapping de champs pour react-hook-form
  fieldArrayName: keyof TFormData; // "linkedClients" | "linkedEntities" | "contactPersons"

  // Champs à utiliser pour la détection de doublons
  duplicateCheckFields: Array<keyof LinkedEntity>;

  // Schéma de validation Zod pour le formulaire
  validationSchema?: ZodSchema<LinkedEntity>;

  // Callbacks personnalisables (Dependency Inversion)
  onDuplicateDetected?: (entity: LinkedEntity) => void;
  renderCustomFields?: (props: CustomFieldsRenderProps<TFormData>) => ReactNode;

  // Configuration de l'admin (pour le bouton Settings)
  adminSettingsUrl?: string; // "/admin/client-relation-types"
  showAdminSettings: boolean; // Afficher le bouton Settings (uniquement pour ADMIN)
}

/**
 * Type générique pour une entité liée
 * Combine les informations personnelles, de contact et de relation
 */
export interface LinkedEntity {
  id?: string;
  dbId?: string;
  isActive?: boolean;
  relationship?: string;
  photo?: File | string | null;

  // Champs PersonalInformation
  civility?: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string | Date;
  birthPlace?: string;
  nationality?: string;
  profession?: string;
  rating?: number;
  info?: string;
  company?: string;

  // Référence
  prefix?: string;
  fetishNumber?: number;
  year?: number;
  startNumber?: number;
  familyNumber?: number;

  // Champs ContactInformation
  address?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  phone?: string;
  homePhone?: string;
  officePhone?: string;
  email?: string;
  fax?: string;

  // Documents
  documents?: Array<{
    file?: File;
    id?: string;
    type?: string;
    name?: string;
    size?: number;
    url?: string;
  }>;

  // Permet l'extension avec d'autres champs
  [key: string]: unknown;
}

/**
 * Props pour le rendu de champs personnalisés
 * Permet l'extension du composant via Dependency Inversion
 */
export interface CustomFieldsRenderProps<TFormData extends Record<string, unknown>> {
  register: UseFormRegister<TFormData>;
  control: Control<TFormData>;
  errors: FieldErrors<TFormData>;
  watch: UseFormWatch<TFormData>;
  setValue: UseFormSetValue<TFormData>;
  index: number;
  entity: LinkedEntity;
}

/**
 * Props du composant LinkedEntitiesList
 * Interface Segregation: expose uniquement ce qui est nécessaire
 */
export interface LinkedEntitiesListProps<TFormData extends Record<string, unknown>> {
  control: Control<TFormData>;
  errors: FieldErrors<TFormData>;
  setValue: UseFormSetValue<TFormData>;
  config: LinkedEntitiesConfig<TFormData>;
  currentEntityId?: string;
  onDeleteDocument: (id: string) => void;
  userRole?: string;
  isModalOpen: boolean;
  setIsModalOpen: (isOpen: boolean) => void;
  removeEntity: (id: string, index: number) => void;
  companies?: Array<{ label: string; value: string }>;
}

/**
 * Type pour les options de relation (types de relation, fonctions, etc.)
 */
export interface RelationTypeOption {
  value: string;
  label: string;
}

/**
 * Hook générique pour récupérer les types de relation
 */
export interface UseRelationTypesResult {
  relationTypes: RelationTypeOption[];
  isLoading: boolean;
  error: string | null;
}
