import { validateSession } from "@/lib/lucia";
import { getAllSupplierCategoriesService } from "@/services/supplier-category/supplierCategory.service";
import SupplierCategoriesForm from "./form";

export default async function SupplierCategoriesPage() {
  const { user } = await validateSession();

  if (!user.organizationId) {
    throw new Error("Organisation non trouvée");
  }

  const categories = await getAllSupplierCategoriesService(user.organizationId);
  const initialCategories = categories.map((cat) => cat.label);

  return (
    <SupplierCategoriesForm
      initialCategories={initialCategories}
    />
  );
}
