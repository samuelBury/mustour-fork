import { getSupplierCategoriesByOrganizationId } from "@/repository/supplier-category/queries";
import {
  syncSupplierCategories,
  createSupplierCategory,
  deleteSupplierCategory,
} from "@/repository/supplier-category/mutations";

export const getAllSupplierCategoriesService = async (
  organizationId: string
) => {
  return getSupplierCategoriesByOrganizationId(organizationId);
};

export const syncSupplierCategoriesService = async (
  organizationId: string,
  labels: string[]
) => {
  return syncSupplierCategories(organizationId, labels);
};

export const createSupplierCategoryService = async (
  organizationId: string,
  label: string
) => {
  return createSupplierCategory(organizationId, label);
};

export const deleteSupplierCategoryService = async (id: string) => {
  return deleteSupplierCategory(id);
};
