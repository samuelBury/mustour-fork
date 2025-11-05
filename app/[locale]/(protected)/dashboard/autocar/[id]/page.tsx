import FlightForm from "@/components/Flight/CreateFlight/FlightForm";
import { FlightFormData, FlightWithMaxBaggageWeight } from "@/types/flight";
import { logger } from "@/utils/logger";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import { getFlightById, updateFlight } from "@/actions/flight.actions";
import { TransportMode } from "@prisma/client";

export const metadata: Metadata = {
  title: "Modifier un autocar",
  description: "Modifier les informations d'un autocar existant",
};

interface EditAutocarPageProps {
  params: Promise<{ id: string }>;
}

const EditAutocarPage = async ({ params }: EditAutocarPageProps) => {
  const hasUpdateAutocarFeature = await hasFeature(FEATURES.CREATE_AUTO_CAR);

  if (!hasUpdateAutocarFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { id } = await params;
  const autocar = await getFlightById(id, "AUTOCAR" as TransportMode);

  console.log(autocar);

  // Vérifier que c'est bien un autocar et non un vol
  // if (
  //   !autocar ||
  //   (autocar.transportMode && autocar.transportMode !== "autocar")
  // ) {
  //   notFound();
  // }

  const handleUpdateAutocar = async (
    data: FlightFormData,
    documentsToDelete: string[]
  ) => {
    "use server";

    try {
      // Forcer le transportMode à autocar
      const autocarData = {
        ...data,
        transportMode: "AUTOCAR" as TransportMode,
      };

      const result = await updateFlight(id, autocarData, documentsToDelete);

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
            "Une erreur est survenue lors de la mise à jour de l'autocar",
        };
      }
    } catch (error) {
      logger({
        message: "Erreur lors de la mise à jour de l'autocar",
        context: error,
      }).error();
      return {
        success: false,
        error: "Une erreur est survenue lors de la mise à jour de l'autocar",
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
        <h1 className="text-2xl font-bold mb-6">Gestion de l'autocar</h1>

        <div className="bg-white/90 backdrop-blur-sm p-2 rounded-lg">
          <FlightForm
            initialData={autocar as FlightWithMaxBaggageWeight}
            onSubmit={handleUpdateAutocar}
            transportType="autocar"
            isEdit={true}
          />
        </div>
      </div>
    </div>
  );
};

export default EditAutocarPage;
