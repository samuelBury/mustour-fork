import { createAutocar } from "@/actions/autocar.actions";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import AutocarForm from "@/components/Autocar/CreateAutocar";
import { AutocarFormData } from "@/types/autocar";
import { logger } from "@/utils/logger";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ajouter un autocar",
  description: "Créer un nouvel autocar dans le système",
};

interface AddAutocarPageProps {
  searchParams: Promise<{
    departureCountry?: string;
    departureCity?: string;
    arrivalCountry?: string;
    arrivalCity?: string;
    tripId?: string;
    direction?: string;
  }>;
}
const AddAutocarPage = async ({
  searchParams: searchParamsPromise,
}: AddAutocarPageProps) => {
  const hasCreateAutocarFeature = await hasFeature(FEATURES.CREATE_AUTO_CAR);
  const searchParams = await searchParamsPromise;

  if (!hasCreateAutocarFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const initialData: Partial<AutocarFormData> = {
    departureCountry: searchParams?.departureCountry || "",
    departureCity: searchParams?.departureCity || "",
    arrivalCountry: searchParams?.arrivalCountry || "",
    arrivalCity: searchParams?.arrivalCity || "",
  };

  const handleCreateAutocar = async (data: AutocarFormData) => {
    "use server";

    try {
      const result = await createAutocar(data, searchParams?.tripId, searchParams?.direction);

      if (result.success) {
        return { success: true, autocarId: result.autocarId };
      } else {
        return {
          success: false,
          error:
            result.error ||
            "Une erreur est survenue lors de la création de l'autocar",
        };
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la création de l'autocar",
        context: error,
      }).error();
      return {
        success: false,
        error: "Une erreur est survenue lors de la création de l'autocar",
      };
    }
  };

  return (
    <div
      className="py-8 bg-cover bg-center bg-no-repeat rounded-lg p-8"
      style={{
        backgroundImage: "url('/images/plane.webp')",
      }}
    >
      <h1 className="text-2xl font-bold mb-6">Ajouter un nouvel autocar</h1>
      <AutocarForm prefilledData={initialData} onSubmit={handleCreateAutocar} />
    </div>
  );
};

export default AddAutocarPage;
