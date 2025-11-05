import { updateFlight, getFlightById } from "@/actions/flight.actions";

import FlightTabs from "@/components/Flight/FlightTabs";

import { FlightFormData, FlightWithMaxBaggageWeight } from "@/types/flight";
import { logger } from "@/utils/logger";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import { TransportMode } from "@prisma/client";

export const metadata: Metadata = {
  title: "Modifier un vol",
  description: "Modifier les informations d'un vol existant",
};

interface EditFlightPageProps {
  params: Promise<{ id: string }>;
}

const EditFlightPage = async ({ params }: EditFlightPageProps) => {
  const hasUpdateFlightFeature = await hasFeature(FEATURES.CREATE_FLIGHT);

  if (!hasUpdateFlightFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { id } = await params;
  const flight = await getFlightById(id, "FLIGHT" as TransportMode);
  console.log("flight", id);
  if (!flight) {
    notFound();
  }

  const handleUpdateFlight = async (
    data: FlightFormData,
    documentsToDelete: string[]
  ) => {
    "use server";

    try {
      const result = await updateFlight(id, data, documentsToDelete);

      if (result.success) {
        return {
          success: true,
          flight: result.flight,
        };
      } else {
        return {
          success: false,
          error:
            result.error ||
            "Une erreur est survenue lors de la mise à jour du vol",
        };
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la mise à jour du vol",
        context: error,
      }).error();
      return {
        success: false,
        error: "Une erreur est survenue lors de la mise à jour du vol",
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
      <div className="">
        <h1 className="text-2xl font-bold mb-6">
          Gestion du vol {flight.transportNumber}
        </h1>

        <div className="bg-white/90 backdrop-blur-sm p-2 rounded-lg">
          <FlightTabs
            flight={flight as FlightWithMaxBaggageWeight}
            onSubmit={handleUpdateFlight}
            isEdit={true}
          />
        </div>
      </div>
    </div>
  );
};

export default EditFlightPage;
