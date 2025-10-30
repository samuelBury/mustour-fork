import { TripFormData } from "@/types/trip";
import { formatDateToISO } from "@/utils/date";
import {
  Trip,
  TripFlight,
  TripTransfer,
  TripAccommodation,
  Flight,
  Autocar,
  Hosting,
  PricingPeriod,
  SeatPurchase,
  SeatBaggage,
  GeneralInfos,
  Document,
} from "@prisma/client";
import { luggageCount } from "@/lib/flight/helpers";

const formatDirection = (direction: "ALLER" | "RETOUR" | null) => {
  return direction === "ALLER"
    ? { aller: true, retour: false }
    : direction === "RETOUR"
    ? { aller: false, retour: true }
    : {};
};

const formatTripData = (data: {
  trip: Trip;
  flights?: (TripFlight & {
    flight: Flight & {
      seatPurchases?: SeatPurchase & {
        seatBaggages?: SeatBaggage[];
      };
    };
    linkedTransfers?: (TripTransfer & { autocar: Autocar })[];
  })[];
  transfers?: (TripTransfer & { autocar: Autocar })[];
  accommodations?: (TripAccommodation & {
    hosting: Hosting;
    pricingPeriod: PricingPeriod | null;
    partialPricings?: {
      id: string;
      tripAccommodationId: string;
      subPeriodId: string;
      isPartial: boolean;
      createdAt: Date;
      updatedAt: Date;
    }[];
  })[];
  documents?: Document[];
}) => {
  return {
    ...data,
    trip: {
      ...data.trip,
      startDate: formatDateToISO(new Date(data.trip.startDate)),
      endDate: formatDateToISO(new Date(data.trip.endDate)),
    },
    flights: data.flights
      ? data.flights.map((flight) => ({
          ...flight,
          dbId: flight.id,
          handLuggageCount:
            flight.flight.seatPurchases &&
            Array.isArray(flight.flight.seatPurchases)
              ? luggageCount(flight.flight.seatPurchases, "handLuggage")
              : 0,
          holdLuggageCount:
            flight.flight.seatPurchases &&
            Array.isArray(flight.flight.seatPurchases)
              ? luggageCount(flight.flight.seatPurchases, "holdLuggage")
              : 0,
          arrivalCity: flight.flight.arrivalCity,
          departureCity: flight.flight.departureCity,
          arrivalDate: formatDateToISO(new Date(flight.flight.arrivalDate)),
          departureDate: formatDateToISO(new Date(flight.flight.departureDate)),
          departureTime: flight.flight.departureTime,
          departureTerminal: flight.flight.departureTerminal,
          arrivalTerminal: flight.flight.arrivalTerminal,
          departureGateTime: flight.flight.departureGateTime,
          arrivalGateTime: flight.flight.arrivalLandingTime,
          direction: formatDirection(flight.direction),
          departureLocation: flight.flight.departureLocation,
          arrivalLocation: flight.flight.arrivalLocation,
          pax: flight.flight.totalSeats,
          // Ajouter les transferts liés
          linkedTransfers: flight.linkedTransfers
            ? flight.linkedTransfers.map(
                (transfer: TripTransfer & { autocar: Autocar }) => ({
                  ...transfer,
                  dbId: transfer.id,
                  section: "transfert",
                  departureDate: formatDateToISO(
                    new Date(transfer.autocar.departureDate)
                  ),
                  arrivalDate: formatDateToISO(
                    new Date(transfer.autocar.arrivalDate)
                  ),
                  departureCity: transfer.autocar.departureCity,
                  arrivalCity: transfer.autocar.arrivalCity,
                  departureCountry: transfer.autocar.departureCountry,
                  arrivalCountry: transfer.autocar.arrivalCountry,
                  transportNumber: transfer.autocar.transportNumber,
                  departureTerminal: transfer.autocar.departureTerminal,
                  departureGateTime: transfer.autocar.departureGateTime,
                  direction: formatDirection(transfer.direction),
                  pax: transfer.autocar.totalSeats,
                })
              )
            : [],
          linkedTransfersCount: flight.linkedTransfers
            ? flight.linkedTransfers.length
            : 0,
        }))
      : [],
    transfers: data.transfers
      ? data.transfers.map((transfer: TripTransfer & { autocar: Autocar }) => ({
          ...transfer,
          dbId: transfer.id,
          departureDate: formatDateToISO(
            new Date(transfer.autocar.departureDate)
          ),
          arrivalDate: formatDateToISO(new Date(transfer.autocar.arrivalDate)),
          departureCity: transfer.autocar.departureCity,
          arrivalCity: transfer.autocar.arrivalCity,
          departureCountry: transfer.autocar.departureCountry,
          arrivalCountry: transfer.autocar.arrivalCountry,
          transportNumber: transfer.autocar.transportNumber,
          departureTerminal: transfer.autocar.departureTerminal,
          departureGateTime: transfer.autocar.departureGateTime,
          direction: formatDirection(transfer.direction),
          pax: transfer.autocar.totalSeats,
        }))
      : [],
    accommodations: data.accommodations
      ? data.accommodations.map(
          (
            accommodation: TripAccommodation & {
              hosting: Hosting & {
                generalInfos: GeneralInfos;
              };
              pricingPeriod: PricingPeriod;
              partialPricings?: {
                id: string;
                tripAccommodationId: string;
                subPeriodId: string;
                isPartial: boolean;
                createdAt: Date;
                updatedAt: Date;
              }[];
            }
          ) => ({
            ...accommodation,
            dbId: accommodation.id,
            title: accommodation.hosting.title,
            address: accommodation.hosting.address,
            city: accommodation.hosting.city,
            country: accommodation.hosting.country,
            pax: accommodation.hosting?.generalInfos?.numberOfMaxPeople,
            partialPricings: accommodation.partialPricings || [],
          })
        )
      : [],
    documents: data.documents
      ? data.documents.map((doc) => ({
          id: doc.id,
          name: doc.fileName,
          size: doc.fileSize,
          type: doc.mimeType,
          url: doc.fileUrl,
        }))
      : [],
  };
};

export default formatTripData;

export type TripDataFromServer = ReturnType<typeof formatTripData>;
