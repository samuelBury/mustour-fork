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
} from "@/types/flight";
import {
  BaggageType,
  ClientType,
  SeatClass,
  SeatCategory,
  SeatBaggage,
} from "@/types/seatPurchase";

export const formatFlightData = (
  flightData: Flight & {
    documents: Document[];
    flightClasses?: FlightClass[];
    flightOptions?: FlightOption[];
    flightAgencies?: (FlightAgency & {
      flightAgencySeats?: FlightAgencySeat[];
      flightClients?: FlightClient[];
    })[];
    stopovers?: FlightStopover[];
    seatPurchases?: (SeatPurchase & {
      seatBaggages?: SeatBaggage[];
    })[];
  }
): FlightWithMaxBaggageWeight => {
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
        arrivalDate: formatDate(new Date(stopover.arrivalDate)),
        arrivalTime: stopover.arrivalTime,
        arrivalInformation: stopover.arrivalInformation || "",
        departureCountry: stopover.departureCountry,
        departureCity: stopover.departureCity,
        departureAirport: stopover.departureAirport,
        departureTerminal: stopover.departureTerminal || "",
        departureDate: formatDate(new Date(stopover.departureDate)),
        departureTime: stopover.departureTime,
        departureInformation: stopover.departureInformation || "",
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
        date: sp.date ? sp.date.toISOString().split("T")[0] : undefined,
        baggage: sp.baggage ? (sp.baggage as any) : [],
        seatBaggages:
          sp.seatBaggages?.map((sb) => ({
            id: sb.id,
            baggageType: sb.baggageType as BaggageType,
            weight: sb.weight,
            isIncluded: sb.isIncluded,
            price: sb.price,
            customType: sb.customType || undefined,
          })) || [],
        commissions: sp.commissions ? (sp.commissions as any) : [],
      })) || [],
  };
};
