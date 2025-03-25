import {
  Flight,
  FlightClass,
  FlightOption,
  FlightAgency,
  Document,
  FlightAgencySeat,
} from "@prisma/client";
import { FlightFormData, FlightOptionFormData } from "@/types/flight";

export const formatFlightData = (
  flightData: Flight & {
    documents: Document[];
    flightClasses?: FlightClass[];
    flightOptions?: FlightOption[];
    flightAgencies?: FlightAgency[];
  }
): FlightFormData => {
  const formatDate = (date: Date) => date.toISOString().split("T")[0];

  return {
    id: flightData.id,
    departureCountry: flightData.departureCountry,
    departureCity: flightData.departureCity,
    departureAirport: flightData.departureAirport,
    departureTerminal: flightData.departureTerminal || "",
    departureDate: formatDate(new Date(flightData.departureDate)),
    departureTime: flightData.departureTime,
    departureGateTime: flightData.departureGateTime || "",
    departureGatePlace: flightData.departureGatePlace || "",
    departureInformation: flightData.departureInformation || "",
    arrivalCountry: flightData.arrivalCountry,
    arrivalCity: flightData.arrivalCity,
    arrivalAirport: flightData.arrivalAirport,
    arrivalTerminal: flightData.arrivalTerminal || "",
    arrivalDate: formatDate(new Date(flightData.arrivalDate)),
    arrivalTime: flightData.arrivalTime,
    arrivalGMT: flightData.arrivalGMT || "",
    arrivalLandingTime: flightData.arrivalLandingTime || "",
    arrivalInformation: flightData.arrivalInformation || "",
    flightNumber: flightData.flightNumber,
    airline: flightData.airline,
    aircraftType: flightData.aircraftType || "",
    totalSeats: flightData.totalSeats,
    documents:
      flightData.documents?.map((doc: Document) => ({
        id: doc.id,
        name: doc.fileName,
        url: doc.fileUrl,
        type: doc.mimeType,
        size: doc.fileSize,
      })) || [],
    flightClasses: flightData.flightClasses.map((fc: FlightClass) => ({
      id: fc.id,
      name: fc.name,
      availableSeats: fc.availableSeats,
      price: fc.price,
      baggageWeight: fc.baggageWeight,
    })),
    flightOptions:
      flightData.flightOptions?.map((fo: FlightOptionFormData) => ({
        id: fo.id,
        type: fo.type,
        details: fo.details || "",
      })) || [],

    flightAgencies: flightData.flightAgencies || [],
  };
};
