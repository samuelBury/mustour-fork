import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import ClientSheet from "@/components/ClientSheet";
import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";

const NewClientPage = async () => {
  const { user } = await validateSession();
  if (!user) {
    redirect("/sign-in");
  }

  const hasCreateClientFeature = await hasFeature(FEATURES.CREATE_CLIENT);

  if (!hasCreateClientFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  return (
    <div>
      <ClientSheet userRole={user.role} />
    </div>
  );
};

export default NewClientPage;
