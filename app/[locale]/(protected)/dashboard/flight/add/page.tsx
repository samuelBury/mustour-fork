import { createFlight } from "@/actions/flight.actions";
import { hasFeature } from "@/actions/user-features";
import { finalizeTemporaryProduct } from "@/actions/tripActions";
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
    departureLocation?: string;
    arrivalCountry?: string;
    arrivalCity?: string;
    arrivalLocation?: string;
    departureDate?: string;
    arrivalDate?: string;
    departureTime?: string;
    departureTerminal?: string;
    transportCompany?: string;
    transportNumber?: string;
    tripId?: string;
    direction?: string;
    isTemporary?: string;
    tempProductId?: string;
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
    departureLocation: searchParams?.departureLocation || "",
    arrivalCountry: searchParams?.arrivalCountry || "",
    arrivalCity: searchParams?.arrivalCity || "",
    arrivalLocation: searchParams?.arrivalLocation || "",
    departureDate: searchParams?.departureDate || "",
    arrivalDate: searchParams?.arrivalDate || "",
    departureTime: searchParams?.departureTime || "",
    departureTerminal: searchParams?.departureTerminal || "",
    transportCompany: searchParams?.transportCompany || "",
    transportNumber: searchParams?.transportNumber || "",
    tripId: searchParams?.tripId || undefined,
    direction: searchParams?.direction as "aller" | "retour" | undefined,
  };

  const isTemporary = searchParams?.isTemporary === "true";
  const tempProductId = searchParams?.tempProductId;

  const handleCreateFlight = async (data: FlightFormData) => {
    "use server";

    try {
      const result = await createFlight(
        data,
        data.tripId || searchParams?.tripId,
        data.direction || searchParams?.direction
      );

      if (result.success) {
        // If this was a temporary product, finalize it
        if (isTemporary && tempProductId && searchParams?.tripId) {
          await finalizeTemporaryProduct({
            tripId: searchParams.tripId,
            tempProductId: tempProductId,
            realProductId: result.flightId,
            productType: "flight",
          });
        }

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
      <h1 className="text-2xl font-bold mb-6">
        {isTemporary ? "Finaliser le vol temporaire" : "Ajouter un nouveau vol"}
      </h1>
      {isTemporary && (
        <div className="bg-orange-100 border-l-4 border-orange-500 p-4 mb-6">
          <p className="text-orange-700">
            Vous finalisez un produit temporaire. Les champs sont pré-remplis
            avec les données saisies.
          </p>
        </div>
      )}
      <FlightForm onSubmit={handleCreateFlight} prefilledData={initialData} />
    </div>
  );
};

export default AddFlightPage;
