import {
  Flight,
  FlightClass,
  FlightOption,
  FlightAgency,
  Document,
  FlightStopover,
  SeatPurchase,
  FlightAgencySeat,
  FlightClient,
} from "@prisma/client";
import {
  FlightOptionFormData,
  FlightWithMaxBaggageWeight,
  FlightRawData,
} from "@/types/flight";
import {
  BaggageType,
  ClientType,
  SeatClass,
  SeatCategory,
  SeatBaggage,
} from "@/types/seatPurchase";
import { formatDateToISO } from "@/utils/date";

export const formatFlightData = (
  flightData: Flight & {
    documents: Document[];
    flightClasses?: FlightClass[];
    flightOptions?: FlightOption[];
    flightAgencies?: (FlightAgency & {
      flightAgencySeats?: FlightAgencySeat[];
      flightClients?: FlightClient[];
    })[];
    flightAgencySeats?: (FlightAgencySeat & {
      seatBaggages?: SeatBaggage[];
    })[];
    stopovers?: FlightStopover[];
    seatPurchases?: (SeatPurchase & {
      seatBaggages?: SeatBaggage[];
    })[];
  }
): FlightWithMaxBaggageWeight => {
  return {
    id: flightData.id,
    departureCountry: flightData.departureCountry,
    departureCity: flightData.departureCity,
    departureAirport: flightData.departureAirport,
    departureTerminal: flightData.departureTerminal || "",
    departureDate: formatDateToISO(new Date(flightData.departureDate)),
    departureTime: flightData.departureTime,
    departureGateTime: flightData.departureGateTime || "",
    departureGatePlace: flightData.departureGatePlace || "",
    departureInformation: flightData.departureInformation || "",
    departureAirportIATA: flightData.departureAirportIATA || "",
    arrivalCountry: flightData.arrivalCountry,
    arrivalCity: flightData.arrivalCity,
    arrivalAirport: flightData.arrivalAirport,
    arrivalTerminal: flightData.arrivalTerminal || "",
    arrivalDate: formatDateToISO(new Date(flightData.arrivalDate)),
    arrivalTime: flightData.arrivalTime,
    arrivalGMT: flightData.arrivalGMT || "",
    arrivalLandingTime: flightData.arrivalLandingTime || "",
    arrivalInformation: flightData.arrivalInformation || "",
    arrivalAirportIATA: flightData.arrivalAirportIATA || "",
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
    flightClasses:
      flightData.flightClasses?.map((fc: FlightClass) => ({
        id: fc.id,
        dbId: fc.id,
        name: fc.name,
        availableSeats: fc.availableSeats,
        price: fc.price,
        baggageWeight: fc.baggageWeight,
      })) || [],
    flightOptions:
      flightData.flightOptions?.map((fo: FlightOptionFormData) => ({
        id: fo.id,
        dbId: fo.id,
        type: fo.type,
        details: fo.details || "",
      })) || [],

    flightAgencies:
      flightData.flightAgencies?.map(
        (fa: FlightAgency & { flightAgencySeats?: FlightAgencySeat[] }) => ({
          id: fa.id,
          dbId: fa.id,
          agencyName: fa.agencyName,
          responsibleName: fa.responsibleName,
          responsibleRole: fa.responsibleRole,
          organizationId: fa.organizationId,
          userId: fa.userId,
          totalSeats: fa.totalSeats,
          hasAccess: fa.hasAccess,
          createdAt: fa.createdAt,
          updatedAt: fa.updatedAt,
          flightId: fa.flightId,
          flightAgencySeats: fa.flightAgencySeats?.map(
            (fs: FlightAgencySeat) => ({
              id: fs.id,
              dbId: fs.id,
              clientType: fs.clientType as ClientType,
              seatClass: fs.seatClass as SeatClass,
              category: fs.category as SeatCategory,
              basePrice: fs.basePrice,
              sellingPrice: fs.sellingPrice,
              airportTax: fs.airportTax,
              quantity: fs.quantity,
              totalSeats: fs.quantity,
              seatPurchaseId: fs.seatPurchaseId,
            })
          ),
        })
      ) || [],
    stopovers:
      flightData.stopovers?.map((stopover: FlightStopover) => ({
        id: stopover.id,
        dbId: stopover.id,
        arrivalCountry: stopover.arrivalCountry,
        arrivalCity: stopover.arrivalCity,
        arrivalAirport: stopover.arrivalAirport,
        arrivalTerminal: stopover.arrivalTerminal || "",
        arrivalDate: formatDateToISO(new Date(stopover.arrivalDate)),
        arrivalTime: stopover.arrivalTime,
        arrivalAirportIATA: stopover.arrivalAirportIATA || "",
        arrivalInformation: stopover.arrivalInformation || "",
        departureCountry: stopover.departureCountry,
        departureCity: stopover.departureCity,
        departureAirport: stopover.departureAirport,
        departureTerminal: stopover.departureTerminal || "",
        departureDate: formatDateToISO(new Date(stopover.departureDate)),
        departureTime: stopover.departureTime,
        departureInformation: stopover.departureInformation || "",
        departureAirportIATA: stopover.departureAirportIATA || "",
      })) || [],
    flightAgencySeats:
      flightData.flightAgencySeats?.filter(fs => fs.allocationType === 'SALE').map((fs) => ({
        id: fs.id,
        flightAgencyId: fs.flightAgencyId,
        clientType: fs.clientType as ClientType,
        seatClass: fs.seatClass as SeatClass,
        category: fs.category as SeatCategory,
        groupName: fs.groupName,
        quotaMode: fs.quotaMode as "base" | "max",
        basePrice: fs.basePrice,
        airportTax: fs.airportTax,
        sellingPrice: fs.sellingPrice,
        quantity: fs.quantity,
        baggages: fs.seatBaggages,
      })) || [],
    flightAgencySeatsAllotment:
      flightData.flightAgencySeats?.filter(fs => fs.allocationType === 'ALLOTMENT').map((fs) => ({
        id: fs.id,
        flightAgencyId: fs.flightAgencyId,
        clientType: fs.clientType as ClientType,
        seatClass: fs.seatClass as SeatClass,
        category: fs.category as SeatCategory,
        groupName: fs.groupName,
        quotaMode: fs.quotaMode as "base" | "max",
        basePrice: fs.basePrice,
        airportTax: fs.airportTax,
        sellingPrice: fs.sellingPrice,
        quantity: fs.quantity,
        baggages: fs.seatBaggages,
      })) || [],
    seatPurchases:
      flightData.seatPurchases?.map((sp) => ({
        id: sp.id,
        clientType: sp.clientType as ClientType,
        seatClass: sp.seatClass as SeatClass,
        category: sp.category as SeatCategory,
        basePrice: sp.basePrice,
        airportTax: sp.airportTax,
        quantity: sp.quantity,
        date: sp.date ? formatDateToISO(sp.date) : undefined,
        baggage: sp.baggage ? (sp.baggage as any) : [],
        seatBaggages: sp.seatBaggages,
        commissions: sp.commissions ? (sp.commissions as any) : [],
      })) || [],
  };
};

export const luggageCount = (
  seatPurchases: FlightRawData["seatPurchases"],
  type: "handLuggage" | "holdLuggage"
) => {
  const maxHandLuggageWeight = seatPurchases
    .filter((b) => b.seatBaggages?.some((sb) => sb.baggageType === type))
    .reduce((acc, b) => {
      const maxHandLuggageWeight = Math.max(
        ...(b.seatBaggages
          ?.filter((sb) => sb.baggageType === type)
          .map((sb) => sb.weight || 0) || [0])
      );
      return Math.max(acc, maxHandLuggageWeight);
    }, 0);

  return maxHandLuggageWeight;
};
