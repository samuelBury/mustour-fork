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

interface AddFlightPageProps {
  searchParams: Promise<{
    departureCountry?: string;
    departureCity?: string;
    arrivalCountry?: string;
    arrivalCity?: string;
    departureDate?: string;
    arrivalDate?: string;
    departureTime?: string;
    tripId?: string;
    direction?: string;
  }>;
}

const AddFlightPage = async ({
  searchParams: searchParamsPromise,
}: AddFlightPageProps) => {
  const hasCreateFlightFeature = await hasFeature(FEATURES.CREATE_FLIGHT);
  const searchParams = await searchParamsPromise;

  if (!hasCreateFlightFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  // Création des valeurs initiales à partir des query params
  const initialData: Partial<FlightFormData> = {
    departureCountry: searchParams?.departureCountry || "",
    departureCity: searchParams?.departureCity || "",
    arrivalCountry: searchParams?.arrivalCountry || "",
    arrivalCity: searchParams?.arrivalCity || "",
    departureDate: searchParams?.departureDate || "",
    arrivalDate: searchParams?.arrivalDate || "",
    departureTime: searchParams?.departureTime || "",
    tripId: searchParams?.tripId || undefined,
    direction: searchParams?.direction as "aller" | "retour" | undefined,
  };

  const handleCreateFlight = async (data: FlightFormData) => {
    "use server";

    try {
      const result = await createFlight(data, data.tripId || searchParams?.tripId, data.direction || searchParams?.direction);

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
      <h1 className="text-2xl font-bold mb-6">Ajouter un nouveau vol</h1>
      <FlightForm onSubmit={handleCreateFlight} prefilledData={initialData} />
    </div>
  );
};

export default AddFlightPage;
