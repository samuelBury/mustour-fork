import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import SupplierSheet from "@/components/SupplierSheet";

export default async function NewSupplierPage() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">Nouveau Fournisseur</h1>
      <SupplierSheet userRole={user.role} />
    </div>
  );
}
