import { updateFlight, getFlightById } from "@/actions/flight.actions";
import FlightForm from "@/components/Flight/FlightForm";
import FlightInfo from "@/components/Flight/FlightInfo";
import { FlightFormData } from "@/types/flight";
import { formatDate } from "@/utils/date";
import { logger } from "@/utils/logger";
import { Flight, Document, FlightClass, FlightOption } from "@prisma/client";
import { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Modifier un vol",
  description: "Modifier les informations d'un vol existant",
};

interface EditFlightPageProps {
  params: Promise<{ id: string }>;
}

async function formatFlightData(
  flight: Flight & {
    documents?: Document[];
    flightClasses?: FlightClass[];
    flightOptions?: FlightOption[];
  }
): Promise<Partial<FlightFormData>> {
  if (!flight) return {};

  // Convertir les dates au format attendu par le formulaire (YYYY-MM-DD)
  const formatDate = (date: Date) => {
    return date.toISOString().split("T")[0];
  };

  return {
    departureCountry: flight.departureCountry,
    departureCity: flight.departureCity,
    departureAirport: flight.departureAirport,
    departureTerminal: flight.departureTerminal || "",
    departureDate: formatDate(new Date(flight.departureDate)),
    departureTime: flight.departureTime,
    departureGateTime: flight.departureGateTime || "",
    departureGatePlace: flight.departureGatePlace || "",
    departureInformation: flight.departureInformation || "",

    arrivalCountry: flight.arrivalCountry,
    arrivalCity: flight.arrivalCity,
    arrivalAirport: flight.arrivalAirport,
    arrivalTerminal: flight.arrivalTerminal || "",
    arrivalDate: formatDate(new Date(flight.arrivalDate)),
    arrivalTime: flight.arrivalTime,
    arrivalGMT: flight.arrivalGMT || "",
    arrivalLandingTime: flight.arrivalLandingTime || "",
    arrivalInformation: flight.arrivalInformation || "",
    flightNumber: flight.flightNumber,
    airline: flight.airline,
    aircraftType: flight.aircraftType || "",
    totalSeats: flight.totalSeats,

    documents: flight.documents.map((doc: Document) => ({
      id: doc.id,
      name: doc.fileName,
      url: doc.fileUrl,
      type: doc.mimeType,
      size: doc.fileSize,
    })),

    flightClasses: flight.flightClasses.map((fc: FlightClass) => ({
      id: fc.id,
      name: fc.name,
      availableSeats: fc.availableSeats,
      price: fc.price,
      baggageWeight: fc.baggageWeight,
    })),

    flightOptions: flight.flightOptions.map((fo: FlightOption) => ({
      id: fo.id,
      type: fo.type,
      details: fo.details || "",
    })),
  };
}

const EditFlightPage = async ({ params }: EditFlightPageProps) => {
  const { id } = await params;
  const flight = await getFlightById(id);

  if (!flight) {
    notFound();
  }

  const formattedData = await formatFlightData(flight);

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
          flight: await formatFlightData(result.flight),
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
      className=" bg-cover bg-center bg-no-repeat rounded-lg p-8"
      style={{
        backgroundImage: "url('/images/plane.webp')",
      }}
    >
      <div className="container mx-auto py-8">
        <h1 className="text-2xl font-bold mb-6">
          Modifier le vol {flight.flightNumber}
        </h1>
        <FlightInfo
          departureCountry={flight.departureCountry}
          departureCity={flight.departureCity}
          departureAirport={flight.departureAirport}
          departureTerminal={flight.departureTerminal}
          departureDate={formatDate(new Date(flight.departureDate))}
          departureTime={flight.departureTime}
          arrivalCountry={flight.arrivalCountry}
          arrivalCity={flight.arrivalCity}
          arrivalAirport={flight.arrivalAirport}
          arrivalTerminal={flight.arrivalTerminal}
          arrivalDate={formatDate(new Date(flight.arrivalDate))}
          arrivalTime={flight.arrivalTime}
          flightNumber={flight.flightNumber}
          airline={flight.airline}
        />
        <div className="flex flex-col gap-4 bg-white p-4">
          <FlightForm
            initialData={formattedData}
            onSubmit={handleUpdateFlight}
            isEdit={true}
          />
        </div>
      </div>
    </div>
  );
};

export default EditFlightPage;
