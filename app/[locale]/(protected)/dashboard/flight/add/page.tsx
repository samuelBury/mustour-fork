import { createFlight } from "@/actions/flight.actions";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import FlightForm from "@/components/Flight/CreateFlight";
import { FlightFormData } from "@/types/flight";
import { logger } from "@/utils/logger";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ajouter un vol",
  description: "Créer un nouveau vol dans le système",
};

const AddFlightPage = async () => {
  const hasCreateFlightFeature = await hasFeature(FEATURES.CREATE_FLIGHT);

  if (!hasCreateFlightFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const handleCreateFlight = async (data: FlightFormData) => {
    "use server";

    try {
      const result = await createFlight(data);

      if (result.success) {
        return { success: true, flightId: result.flightId };
      } else {
        return {
          success: false,
          error:
            result.error ||
            "Une erreur est survenue lors de la création du vol",
        };
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la création du vol",
        context: error,
      }).error();
      return {
        success: false,
        error: "Une erreur est survenue lors de la création du vol",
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
      <div className="container mx-auto">
        <h1 className="text-2xl font-bold mb-6">Ajouter un nouveau vol</h1>
        <FlightForm onSubmit={handleCreateFlight} />
      </div>
    </div>
  );
};

export default AddFlightPage;
