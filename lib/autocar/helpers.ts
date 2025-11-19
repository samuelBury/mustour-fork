import {
  Autocar,
  AutocarClass,
  AutocarOption,
  AutocarAgency,
  Document,
  AutocarStopover,
  SeatPurchase,
  AutocarAgencySeat,
  AutocarClient,
} from "@prisma/client";
import {
  AutocarOptionFormData,
  AutocarWithMaxBaggageWeight,
} from "@/types/autocar";
import {
  BaggageType,
  ClientType,
  SeatClass,
  SeatCategory,
  SeatBaggage,
} from "@/types/seatPurchase";

export const formatAutocarData = (
  autocarData: Autocar & {
    documents: Document[];
    autocarClasses?: AutocarClass[];
    autocarOptions?: AutocarOption[];
    autocarAgencies?: (AutocarAgency & {
      autocarAgencySeats?: AutocarAgencySeat[];
      autocarClients?: AutocarClient[];
    })[];
    stopovers?: AutocarStopover[];
    seatPurchases?: (SeatPurchase & {
      seatBaggages?: SeatBaggage[];
    })[];
  }
): AutocarWithMaxBaggageWeight => {
  const formatDate = (date: Date) => date.toISOString().split("T")[0];

  return {
    id: autocarData.id,
    departureCountry: autocarData.departureCountry,
    departureCity: autocarData.departureCity,
    departureStation: autocarData.departureStation,
    departureTerminal: autocarData.departureTerminal || "",
    departureDate: formatDate(new Date(autocarData.departureDate)),
    departureTime: autocarData.departureTime,
    departureGateTime: autocarData.departureGateTime || "",
    departureGatePlace: autocarData.departureGatePlace || "",
    departureInformation: autocarData.departureInformation || "",
    arrivalCountry: autocarData.arrivalCountry,
    arrivalCity: autocarData.arrivalCity,
    arrivalStation: autocarData.arrivalStation,
    arrivalDate: formatDate(new Date(autocarData.arrivalDate)),
    arrivalTime: autocarData.arrivalTime,
    arrivalInformation: autocarData.arrivalInformation || "",
    autocarNumber: autocarData.autocarNumber,
    company: autocarData.company,
    autocarType: autocarData.autocarType || "",
    transportNumber: autocarData.transportNumber,
    driverName: autocarData.driverName,
    driverPhone: autocarData.driverPhone,
    prestationType: autocarData.prestationType,
    totalSeats: autocarData.totalSeats,
    documents:
      autocarData.documents?.map((doc: Document) => ({
        id: doc.id,
        name: doc.fileName,
        url: doc.fileUrl,
        type: doc.mimeType,
        size: doc.fileSize,
      })) || [],
    autocarClasses:
      autocarData.autocarClasses?.map((fc: AutocarClass) => ({
        id: fc.id,
        dbId: fc.id,
        name: fc.name,
        availableSeats: fc.availableSeats,
        price: fc.price,
        baggageWeight: fc.baggageWeight,
      })) || [],
    autocarOptions:
      autocarData.autocarOptions?.map((fo: AutocarOptionFormData) => ({
        id: fo.id,
        dbId: fo.id,
        type: fo.type,
        details: fo.details || "",
      })) || [],

    autocarAgencies:
      autocarData.autocarAgencies?.map(
        (fa: AutocarAgency & { autocarAgencySeats?: AutocarAgencySeat[] }) => ({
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
          autocarId: fa.autocarId,
          autocarAgencySeats: fa.autocarAgencySeats?.map(
            (fs: AutocarAgencySeat) => ({
              id: fs.id,
              dbId: fs.id,
              clientType: fs.clientType as ClientType,
              seatClass: fs.seatClass as SeatClass,
              category: fs.category as "standard" | "premium" | "flexible",
              basePrice: fs.basePrice,
              sellingPrice: fs.sellingPrice,
              tax: fs.tax,
              quantity: fs.quantity,
              totalSeats: fs.quantity,
              seatPurchaseId: fs.seatPurchaseId,
            })
          ),
        })
      ) || [],
    stopovers:
      autocarData.stopovers?.map((stopover: AutocarStopover) => ({
        id: stopover.id,
        dbId: stopover.id,
        arrivalCountry: stopover.arrivalCountry,
        arrivalCity: stopover.arrivalCity,
        arrivalLocation: stopover.arrivalLocation,
        arrivalTerminal: stopover.arrivalTerminal || "",
        arrivalDate: formatDate(new Date(stopover.arrivalDate)),
        arrivalTime: stopover.arrivalTime,
        arrivalInformation: stopover.arrivalInformation || "",
        departureCountry: stopover.departureCountry,
        departureCity: stopover.departureCity,
        departureLocation: stopover.departureLocation,
        departureTerminal: stopover.departureTerminal || "",
        departureDate: formatDate(new Date(stopover.departureDate)),
        departureTime: stopover.departureTime,
        departureInformation: stopover.departureInformation || "",
      })) || [],
    seatPurchases:
      autocarData.seatPurchases?.map((sp) => ({
        id: sp.id,
        clientType: sp.clientType as ClientType,
        seatClass: sp.seatClass as SeatClass,
        category: sp.category as SeatCategory,
        basePrice: sp.basePrice,
        tax: sp.tax,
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
