import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import ClientSheet from "@/components/ClientSheet";

const NewClientPage = async () => {
  const hasCreateClientFeature = await hasFeature(FEATURES.CREATE_CLIENT);

  if (!hasCreateClientFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  return (
    <div>
      <ClientSheet />
    </div>
  );
};

export default NewClientPage;
