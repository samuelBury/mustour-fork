import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import CompanySheet from "@/components/CompanySheet";

export default async function NewCompanyPage() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">Nouvelle Société</h1>
      <CompanySheet userRole={user.role} />
    </div>
  );
}
