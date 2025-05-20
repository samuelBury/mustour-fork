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
  })[];
  transfers?: (TripTransfer & { autocar: Autocar })[];
  accommodations?: (TripAccommodation & {
    hosting: Hosting;
    pricingPeriod: PricingPeriod | null;
  })[];
}) => {
  const handLuggageCount = data.flights
    ?.map((flight) => {
      return flight.flight.seatPurchases &&
        Array.isArray(flight.flight.seatPurchases)
        ? luggageCount(flight.flight.seatPurchases, "handLuggage")
        : 0;
    })
    .reduce((max, current) => Math.max(max, current || 0), 0);

  const holdLuggageCount = data.flights
    ?.map((flight) => {
      return flight.flight.seatPurchases &&
        Array.isArray(flight.flight.seatPurchases)
        ? luggageCount(flight.flight.seatPurchases, "holdLuggage")
        : 0;
    })
    .reduce((max, current) => Math.max(max, current || 0), 0);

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
          handLuggageCount: handLuggageCount,
          holdLuggageCount: holdLuggageCount,
          arrivalCity: flight.flight.arrivalCity,
          departureCity: flight.flight.departureCity,
          arrivalDate: formatDateToISO(new Date(flight.flight.arrivalDate)),
          departureDate: formatDateToISO(new Date(flight.flight.departureDate)),
          departureTime: flight.flight.departureTime,
          direction: formatDirection(flight.direction),
        }))
      : [],
    transfers: data.transfers
      ? data.transfers.map((transfer: TripTransfer & { autocar: Autocar }) => ({
          ...transfer,
          dbId: transfer.id,
          direction: formatDirection(transfer.direction),
        }))
      : [],
    accommodations: data.accommodations
      ? data.accommodations.map(
          (
            accommodation: TripAccommodation & {
              hosting: Hosting;
              pricingPeriod: PricingPeriod;
            }
          ) => ({
            ...accommodation,
            dbId: accommodation.id,
          })
        )
      : [],
  };
};

export default formatTripData;
