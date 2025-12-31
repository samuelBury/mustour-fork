import { formatDateToISO } from "@/utils/date";
import {
  Trip,
  TripFlight,
  TripTransfer,
  TripAccommodation,
  Flight,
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
      transportAgencySeats?: { quantityBase: number | null }[];
    };
    linkedTransfers?: (TripTransfer & {
      flight: Flight & {
        transportAgencySeats?: { quantityBase: number | null }[];
      };
    })[];
  })[];
  transfers?: (TripTransfer & {
    flight: Flight & {
      transportAgencySeats?: { quantityBase: number | null }[];
    };
  })[];
  accommodations?: (TripAccommodation & {
    hosting: Hosting;
    pricingPeriod:
      | (PricingPeriod & {
          RoomAvailability?: { quantity: number }[];
        })
      | null;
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
          totalSaleSeats: flight.flight.transportAgencySeats
            ? flight.flight.transportAgencySeats.reduce(
                (sum, seat) => sum + (seat.quantityBase || 0),
                0
              )
            : 0,
          // Ajouter les transferts liés
          linkedTransfers: flight.linkedTransfers
            ? flight.linkedTransfers.map(
                (
                  transfer: TripTransfer & {
                    flight: Flight & {
                      transportAgencySeats?: { quantityBase: number | null }[];
                    };
                  }
                ) => ({
                  ...transfer,
                  dbId: transfer.id,
                  section: "transfert",
                  departureDate: formatDateToISO(
                    new Date(transfer.flight.departureDate)
                  ),
                  arrivalDate: formatDateToISO(
                    new Date(transfer.flight.arrivalDate)
                  ),
                  departureCity: transfer.flight.departureCity,
                  arrivalCity: transfer.flight.arrivalCity,
                  departureCountry: transfer.flight.departureCountry,
                  arrivalCountry: transfer.flight.arrivalCountry,
                  transportNumber: transfer.flight.transportNumber,
                  departureTerminal: transfer.flight.departureTerminal,
                  departureGateTime: transfer.flight.departureGateTime,
                  direction: formatDirection(transfer.direction),
                  pax: transfer.flight.totalSeats,
                  totalSaleSeats: transfer.flight.transportAgencySeats
                    ? transfer.flight.transportAgencySeats.reduce(
                        (sum, seat) => sum + (seat.quantityBase || 0),
                        0
                      )
                    : 0,
                })
              )
            : [],
          linkedTransfersCount: flight.linkedTransfers
            ? flight.linkedTransfers.length
            : 0,
        }))
      : [],
    transfers: data.transfers
      ? data.transfers.map(
          (
            transfer: TripTransfer & {
              flight: Flight & {
                transportAgencySeats?: { quantityBase: number | null }[];
              };
            }
          ) => ({
            ...transfer,
            dbId: transfer.id,
            departureDate: formatDateToISO(
              new Date(transfer.flight.departureDate)
            ),
            arrivalDate: formatDateToISO(new Date(transfer.flight.arrivalDate)),
            departureCity: transfer.flight.departureCity,
            arrivalCity: transfer.flight.arrivalCity,
            departureCountry: transfer.flight.departureCountry,
            arrivalCountry: transfer.flight.arrivalCountry,
            transportNumber: transfer.flight.transportNumber,
            departureTerminal: transfer.flight.departureTerminal,
            departureGateTime: transfer.flight.departureGateTime,
            direction: formatDirection(transfer.direction),
            pax: transfer.flight.totalSeats,
            totalSaleSeats: transfer.flight.transportAgencySeats
              ? transfer.flight.transportAgencySeats.reduce(
                  (sum, seat) => sum + (seat.quantityBase || 0),
                  0
                )
              : 0,
          })
        )
      : [],
    accommodations: data.accommodations
      ? data.accommodations.map(
          (
            accommodation: TripAccommodation & {
              hosting: Hosting & {
                generalInfos: GeneralInfos;
              };
              pricingPeriod:
                | (PricingPeriod & {
                    RoomAvailability?: { quantity: number }[];
                  })
                | null;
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
            totalSaleSeats: accommodation.pricingPeriod?.RoomAvailability
              ? accommodation.pricingPeriod.RoomAvailability.reduce(
                  (sum, room) => sum + (room.quantity || 0),
                  0
                )
              : 0,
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
