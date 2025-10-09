/**
 * Types centralisés pour les formulaires d'entités
 * Permet de réutiliser les types de formulaires dans toute l'application
 */

export type {
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddressFormData,
} from "@/components/EntitySheet/configs/clientConfig";

export type {
  CompanyFormData,
  ContactPersonFormData,
} from "@/components/EntitySheet/configs/companyConfig";

export type {
  SupplierFormData,
  CertificationFormData,
} from "@/components/EntitySheet/configs/supplierConfig";

/**
 * Union type de tous les formulaires d'entités
 */
import type { ClientFormData } from "@/components/EntitySheet/configs/clientConfig";
import type { CompanyFormData } from "@/components/EntitySheet/configs/companyConfig";
import type { SupplierFormData } from "@/components/EntitySheet/configs/supplierConfig";

export type EntityFormData =
  | ClientFormData
  | CompanyFormData
  | SupplierFormData;
