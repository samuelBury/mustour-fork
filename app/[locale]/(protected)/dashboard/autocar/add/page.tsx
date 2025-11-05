import { createFlight } from "@/actions/flight.actions";
import { hasFeature } from "@/actions/user-features";
import { finalizeTemporaryProduct } from "@/actions/tripActions";
import { FEATURES } from "@/app/constants/data";
import FlightForm from "@/components/Flight/CreateFlight/FlightForm";
import { FlightFormData } from "@/types/flight";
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
    departureDate?: string;
    arrivalDate?: string;
    departureGateTime?: string;
    transportNumber?: string;
    departureTerminal?: string;
    tripId?: string;
    direction?: string;
    isTemporary?: string;
    tempProductId?: string;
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

  const initialData: Partial<FlightFormData> = {
    departureCountry: searchParams?.departureCountry || "",
    departureCity: searchParams?.departureCity || "",
    arrivalCountry: searchParams?.arrivalCountry || "",
    arrivalCity: searchParams?.arrivalCity || "",
    departureDate: searchParams?.departureDate || "",
    arrivalDate: searchParams?.arrivalDate || "",
    departureGateTime: searchParams?.departureGateTime || "",
    transportNumber: searchParams?.transportNumber || "",
    departureTerminal: searchParams?.departureTerminal || "",
    transportMode: "AUTOCAR" as const, // Force le mode autocar
  };

  const isTemporary = searchParams?.isTemporary === "true";
  const tempProductId = searchParams?.tempProductId;

  const handleCreateAutocar = async (data: FlightFormData) => {
    "use server";

    try {
      // Forcer le transportMode à autocar
      const autocarData = {
        ...data,
        transportMode: "AUTOCAR" as const,
      };

      const result = await createFlight(
        autocarData,
        searchParams?.tripId,
        searchParams?.direction
      );

      if (result.success && result.flightId) {
        // If this was a temporary product, finalize it
        if (isTemporary && tempProductId && searchParams?.tripId) {
          await finalizeTemporaryProduct({
            tripId: searchParams.tripId,
            tempProductId: tempProductId,
            realProductId: result.flightId,
            productType: "autocar",
          });
        }

        return { success: true, autocarId: result.flightId };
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
      <h1 className="text-2xl font-bold mb-6">
        {isTemporary
          ? "Finaliser l'autocar temporaire"
          : "Ajouter un nouvel autocar"}
      </h1>
      {isTemporary && (
        <div className="bg-orange-100 border-l-4 border-orange-500 p-4 mb-6">
          <p className="text-orange-700">
            Vous finalisez un produit temporaire. Les champs sont pré-remplis
            avec les données saisies.
          </p>
        </div>
      )}
      <FlightForm
        prefilledData={initialData}
        onSubmit={handleCreateAutocar}
        transportType="autocar"
      />
    </div>
  );
};

export default AddAutocarPage;
