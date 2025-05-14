import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import Trip from "@/components/Trip";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ajouter un autocar",
  description: "Créer un nouvel autocar dans le système",
};

const AddAutocarPage = async () => {
  const hasCreateTripFeature = await hasFeature(FEATURES.CREATE_TRIP);

  if (!hasCreateTripFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  return (
    <div className="py-8 bg-cover bg-center bg-no-repeat rounded-lg p-8">
      <h1 className="text-2xl font-bold mb-6">Création d'un nouveau voyage</h1>
      <Trip />
    </div>
  );
};

export default AddAutocarPage;
