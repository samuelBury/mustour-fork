import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export const getAllSupplierCategories = async () => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.supplierCategory.findMany({
    where: { organizationId },
    orderBy: { label: "asc" },
  });
};

export const getSupplierCategoryById = async (id: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.supplierCategory.findUnique({
    where: { id, organizationId },
  });
};

export const getSupplierCategoriesByOrganizationId = async (
  organizationId: string
) => {
  return db.supplierCategory.findMany({
    where: { organizationId },
    orderBy: { label: "asc" },
  });
};
