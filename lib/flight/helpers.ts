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
    departureLocation: flightData.departureLocation,
    departureTerminal: flightData.departureTerminal || "",
    departureDate: formatDateToISO(new Date(flightData.departureDate)),
    departureTime: flightData.departureTime,
    departureGateTime: flightData.departureGateTime || "",
    departureGatePlace: flightData.departureGatePlace || "",
    departureInformation: flightData.departureInformation || "",
    departureLocationIATA: flightData.departureLocationIATA || "",
    arrivalCountry: flightData.arrivalCountry,
    arrivalCity: flightData.arrivalCity,
    arrivalLocation: flightData.arrivalLocation,
    arrivalTerminal: flightData.arrivalTerminal || "",
    arrivalDate: formatDateToISO(new Date(flightData.arrivalDate)),
    arrivalTime: flightData.arrivalTime,
    arrivalGMT: flightData.arrivalGMT || "",
    arrivalLandingTime: flightData.arrivalLandingTime || "",
    arrivalInformation: flightData.arrivalInformation || "",
    arrivalLocationIATA: flightData.arrivalLocationIATA || "",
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
          ...fa,
          flightAgencySeats: fa.flightAgencySeats?.map(
            (fs: FlightAgencySeat) => ({
              id: fs.id,
              dbId: fs.id,
              seatClass: fs.seatClass as SeatClass,
              category: fs.category as SeatCategory,
              isAllAges: fs.isAllAges,
              ageTypeId: fs.ageTypeId,
              basePrice: fs.basePrice,
              sellingPrice: fs.sellingPrice,
              currency: fs.currency,
              airportTax: fs.airportTax,
              quantityBase: fs.quantityBase,
              quantityMax: fs.quantityMax,
              totalSeats: fs.quantityBase,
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
        arrivalLocation: stopover.arrivalLocation,
        arrivalTerminal: stopover.arrivalTerminal || "",
        arrivalDate: formatDateToISO(new Date(stopover.arrivalDate)),
        arrivalTime: stopover.arrivalTime,
        arrivalLocationIATA: stopover.arrivalLocationIATA || "",
        arrivalInformation: stopover.arrivalInformation || "",
        departureCountry: stopover.departureCountry,
        departureCity: stopover.departureCity,
        departureLocation: stopover.departureLocation,
        departureTerminal: stopover.departureTerminal || "",
        departureDate: formatDateToISO(new Date(stopover.departureDate)),
        departureTime: stopover.departureTime,
        departureInformation: stopover.departureInformation || "",
        departureLocationIATA: stopover.departureLocationIATA || "",
      })) || [],
    flightAgencySeats:
      flightData.flightAgencySeats
        ?.filter((fs) => fs.allocationType === "SALE")
        .map((fs) => ({
          id: fs.id,
          flightAgencyId: fs.flightAgencyId,
          seatClass: fs.seatClass as SeatClass,
          category: fs.category as SeatCategory,
          isAllAges: fs.isAllAges,
          ageTypeId: fs.ageTypeId,
          groupName: fs.groupName,
          quantityBase: fs.quantityBase,
          quantityMax: fs.quantityMax,
          basePrice: fs.basePrice,
          airportTax: fs.airportTax,
          currency: fs.currency,
          sellingPrice: fs.sellingPrice,
          date: fs.date ? formatDateToISO(fs.date) : undefined,
          baggages: fs.seatBaggages,
        })) || [],
    flightAgencySeatsAllotment:
      flightData.flightAgencySeats
        ?.filter((fs) => fs.allocationType === "ALLOTMENT")
        .map((fs) => ({
          id: fs.id,
          flightAgencyId: fs.flightAgencyId,
          seatClass: fs.seatClass as SeatClass,
          category: fs.category as SeatCategory,
          isAllAges: fs.isAllAges,
          ageTypeId: fs.ageTypeId,
          groupName: fs.groupName,
          quantityBase: fs.quantityBase,
          quantityMax: fs.quantityMax,
          date: fs.date ? formatDateToISO(fs.date) : undefined,
          basePrice: fs.basePrice,
          airportTax: fs.airportTax,
          currency: fs.currency,
          sellingPrice: fs.sellingPrice,
          baggages: fs.seatBaggages,
        })) || [],
    seatPurchases:
      flightData.seatPurchases?.map((sp) => ({
        id: sp.id,
        seatClass: sp.seatClass as SeatClass,
        category: sp.category as SeatCategory,
        isAllAges: sp.isAllAges,
        ageTypeId: sp.ageTypeId,
        basePrice: sp.basePrice,
        airportTax: sp.airportTax,
        currency: sp.currency,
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
