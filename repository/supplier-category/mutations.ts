import { db } from "@/lib/database/db";

export const syncSupplierCategories = async (
  organizationId: string,
  labels: string[]
) => {
  await db.supplierCategory.deleteMany({
    where: { organizationId },
  });

  if (labels.length > 0) {
    await db.supplierCategory.createMany({
      data: labels.map((label) => ({
        label,
        organizationId,
      })),
    });
  }

  return db.supplierCategory.findMany({
    where: { organizationId },
    orderBy: { label: "asc" },
  });
};

export const createSupplierCategory = async (
  organizationId: string,
  label: string
) => {
  return db.supplierCategory.create({
    data: {
      label,
      organization: {
        connect: { id: organizationId },
      },
    },
  });
};

export const deleteSupplierCategory = async (id: string) => {
  return db.supplierCategory.delete({
    where: { id },
  });
};
