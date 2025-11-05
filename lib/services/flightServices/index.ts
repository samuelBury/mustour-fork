import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { formatFlightData } from "@/lib/flight/helpers";
import type {
  FlightFormData,
  FlightWithMaxBaggageWeight,
} from "@/types/flight";
import {
  FlightAgencySeat,
  Prisma,
  FlightAgencySeatAllocationType,
  SeatBaggage,
  TransportMode,
} from "@prisma/client";
import { computeCrudOperations } from "@/lib/utils/crud-operations";
import {
  BaggageType,
  ClientType,
  SeatClass,
  SeatCategory,
} from "@/types/seatPurchase";
import { afterFlightCreated } from "@/services/age-types/afterHooks";

type FlightWithIncludes = Prisma.FlightGetPayload<{
  include: {
    transportClasses: true;
    transportOptions: true;
    documents: true;
    stopovers: true;
    seatPurchases: {
      include: {
        seatBaggages: true;
      };
    };
    transportAgencySeats: {
      include: {
        seatBaggages: true;
        keyValues: true;
      };
    };
  };
}>;

type SeatPurchaseFormData = FlightFormData["seatPurchases"][0];
type FlightAgencySeatFormData = FlightFormData["transportAgencySeats"][0];
type SeatBaggageFormData = SeatPurchaseFormData["seatBaggages"][0];

export const flightService = {
  async createFlight(data: FlightFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour créer un vol"
      );
    }

    const {
      transportClasses,
      transportOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers,
      documents,
      seatPurchases,
      transportAgencySeats,
      responsibleAndNames,
      transportAgencySeatsAllotment,
      allotmentAgencies,
      allotmentBlocks,
      id,
      tripId,
      direction,
      ...flightData
    } = data;

    const createdFlight = await db.$transaction(async (prisma) => {
      const flight = await prisma.flight.create({
        data: {
          ...flightData,
          // Convertir transportMode en majuscules pour Prisma si présent
          ...(flightData.transportMode
            ? { transportMode: flightData.transportMode.toUpperCase() as any }
            : {}),
          reference: `${flightData.departureLocationIATA}-${
            flightData.arrivalLocationIATA
          }-${departureDate}-${new Date().getTime()}`,
          departureDate: new Date(`${departureDate}T${departureTime}`),
          arrivalDate: new Date(`${arrivalDate}T${arrivalTime}`),
          departureTime: departureTime || null,
          arrivalTime: arrivalTime || null,
          organization: {
            connect: { id: user.organizationId },
          },
        },
      });

      if (transportClasses?.length) {
        await prisma.flightClass.createMany({
          data: transportClasses.map((fc) => ({
            name: fc.name,
            availableSeats: fc.availableSeats,
            price: fc.price,
            baggageWeight: fc.baggageWeight,
            flightId: flight.id,
          })),
        });
      }

      if (transportOptions?.length) {
        await prisma.flightOption.createMany({
          data: transportOptions.map((fo) => ({
            type: fo.type,
            details: fo.details || null,
            flightId: flight.id,
          })),
        });
      }

      if (stopovers?.length) {
        await prisma.flightStopover.createMany({
          data: stopovers.map((s) => ({
            departureCountry: s.departureCountry,
            departureCity: s.departureCity,
            departureLocation: s.departureLocation,
            departureLocationIATA: s.departureLocationIATA || null,
            departureTerminal: s.departureTerminal || null,
            departureDate: new Date(`${s.departureDate}T${s.departureTime}`),
            departureTime: s.departureTime,
            departureInformation: s.departureInformation || null,
            arrivalCountry: s.arrivalCountry,
            arrivalCity: s.arrivalCity,
            arrivalLocation: s.arrivalLocation,
            arrivalLocationIATA: s.arrivalLocationIATA || null,
            arrivalTerminal: s.arrivalTerminal || null,
            arrivalDate: new Date(`${s.arrivalDate}T${s.arrivalTime}`),
            arrivalTime: s.arrivalTime,
            arrivalInformation: s.arrivalInformation || null,
            hasBaggageTransfer: s.hasBaggageTransfer ?? true,
            flightId: flight.id,
          })),
        });
      }

      if (seatPurchases?.length) {
        const cleanSeatPurchases = seatPurchases.map((sp) =>
          this.cleanSeatPurchase(sp)
        );
        await this.createNewSeatPurchases(
          prisma,
          flight.id,
          cleanSeatPurchases
        );
      }

      if (transportAgencySeats?.length) {
        for (const seat of transportAgencySeats) {
          const cleanSeat = this.cleanFlightAgencySeat(seat);
          await this.createFlightAgencySeat(prisma, flight.id, cleanSeat);
        }
      }

      if (responsibleAndNames?.length) {
        await prisma.keyValue.createMany({
          data: responsibleAndNames.map((kv) => ({
            key: kv.key,
            value: kv.value,
          })),
        });
      }

      return flight;
    });

    // Appeler le hook après la création du vol
    await afterFlightCreated(createdFlight.id, user.organizationId);

    return createdFlight;
  },

  async getFlightsByOrganization(
    skip: number,
    take: number,
    transportMode: TransportMode
  ) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) return [];

    const flights = await db.flight.findMany({
      where: {
        organizationId: user.organizationId,
        transportMode: transportMode as TransportMode,
      },
      include: { transportClasses: true, transportOptions: true },
      orderBy: { departureDate: "asc" },
      skip,
      take,
    });

    return flights.map((flight) => ({
      ...flight,
      transportClasses: flight.transportClasses.map((fc) => ({
        ...fc,
        dbId: fc.id,
      })),
      transportOptions: flight.transportOptions.map((fo) => ({
        ...fo,
        dbId: fo.id,
      })),
    }));
  },

  async getFlightById(
    id: string,
    transportMode = "FLIGHT" as TransportMode
  ): Promise<FlightWithMaxBaggageWeight | null> {
    const flight = await db.flight.findUnique({
      where: { id_transportMode: { id, transportMode } },
      include: {
        transportClasses: true,
        transportOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
            ageType: true,
          },
        },
        transportAgencySeats: {
          include: {
            seatBaggages: true,
            ageType: true,
          },
        },
        flightAgencies: {
          include: {
            transportAgencySeats: true,
            flightClients: true,
          },
        },
        TripFlight: {
          include: {
            trip: true,
          },
        },
      },
    });

    if (!flight) return null;

    let totalAllocatedSeats = 0;
    for (const agency of flight.flightAgencies) {
      totalAllocatedSeats += agency.totalSeats;
    }

    // Récupérer les bagages avec le poids maximum pour chaque type
    let maxHandLuggageWeight = 0;
    let maxHoldLuggageWeight = 0;

    flight.seatPurchases.forEach((purchase) => {
      purchase.seatBaggages.forEach((baggage) => {
        if (
          baggage.baggageType === "handLuggage" &&
          baggage.weight > maxHandLuggageWeight
        ) {
          maxHandLuggageWeight = baggage.weight;
        }
        if (
          baggage.baggageType === "holdLuggage" &&
          baggage.weight > maxHoldLuggageWeight
        ) {
          maxHoldLuggageWeight = baggage.weight;
        }
      });
    });

    // Convertir les types de baggageType en valeurs valides
    const flightWithFixedBaggageTypes = {
      ...flight,
      flightAgencies: flight.flightAgencies.map((agency) => ({
        ...agency,
        transportAgencySeats: agency.transportAgencySeats.map(
          (seat: FlightAgencySeat) => ({
            ...seat,
          })
        ),
      })),
      transportAgencySeats: flight.transportAgencySeats.map((seat) => ({
        ...seat,
        seatBaggages: seat.seatBaggages.map((baggage) => ({
          ...baggage,
          baggageType: baggage.baggageType as BaggageType,
        })),
      })),
      seatPurchases: flight.seatPurchases
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((purchase) => ({
          ...purchase,
          seatBaggages: purchase.seatBaggages.map((baggage) => ({
            ...baggage,
            baggageType: baggage.baggageType as BaggageType,
          })),
        })),
    };

    const formattedFlight = formatFlightData({
      ...flightWithFixedBaggageTypes,
      flightAgencies: flightWithFixedBaggageTypes.flightAgencies.map(
        (agency) => ({
          id: agency.id,
          flightId: agency.flightId,
          createdAt: agency.createdAt,
          updatedAt: agency.updatedAt,
          agencyName: agency.agencyName,
          responsibleName: agency.responsibleName || "",
          responsibleRole: agency.responsibleRole || "",
          organizationId: agency.organizationId || "",
          userId: agency.userId || "",
          totalSeats: agency.totalSeats,
          hasAccess: agency.hasAccess,
          transportAgencySeats: agency.transportAgencySeats,
          flightClients: agency.flightClients,
        })
      ),
      documents: [],
    });

    // Get allotment agencies (agencies that have allotment seats)
    const allotmentAgencies = flight.flightAgencies.map((agency) => ({
      id: agency.id,
      agencyName: agency.agencyName,
      responsibleName: agency.responsibleName,
      responsibleRole: agency.responsibleRole,
      totalSeats: agency.totalSeats,
      hasAccess: agency.hasAccess,
      transportAgencySeats: agency.transportAgencySeats
        .filter((seat) => seat.allocationType === "ALLOTMENT")
        .map((seat: FlightAgencySeat & { seatBaggages: SeatBaggage[] }) => ({
          id: seat.id,
          ageTypeId: seat.ageTypeId,
          isAllAges: seat.isAllAges,
          seatClass: seat.seatClass as SeatClass,
          category: seat.category as SeatCategory,
          basePrice: seat.basePrice || 0,
          tax: seat.tax || 0,
          sellingPrice: seat.sellingPrice,
          quantityBase: seat.quantityBase || 0,
          quantityMax: seat.quantityMax || 0,
          baggages:
            seat.seatBaggages?.map((sb: SeatBaggage) => ({
              id: sb.id,
              baggageType: sb.baggageType as BaggageType,
              weight: sb.weight,
              isIncluded: sb.isIncluded,
              price: sb.price,
              customType: sb.customType,
              info: sb.info,
              handLuggageIcon: sb.handLuggageIcon,
            })) || [],
        })),
    }));

    // For backward compatibility, also reconstruct allotment blocks from transportAgencySeats
    const allotmentBlocks = [];
    const allotmentSeats = flight.transportAgencySeats.filter(
      (seat) => seat.allocationType === "ALLOTMENT"
    );

    // Group seats by groupName
    const seatsByGroup = allotmentSeats.reduce((acc, seat) => {
      const groupName = seat.groupName || "default";
      if (!acc[groupName]) acc[groupName] = [];
      acc[groupName].push({
        id: seat.id,
        clientType: seat.clientType as ClientType,
        seatClass: seat.seatClass as SeatClass,
        category: seat.category as SeatCategory,
        basePrice: seat.basePrice,
        tax: seat.tax,
        sellingPrice: seat.sellingPrice,
        quantityBase: seat.quantityBase,
        quantityMax: seat.quantityMax,
        baggages: seat.seatBaggages.map((sb: SeatBaggage) => ({
          id: sb.id,
          baggageType: sb.baggageType as BaggageType,
          weight: sb.weight,
          isIncluded: sb.isIncluded,
          price: sb.price,
          customType: sb.customType,
          info: sb.info,
          handLuggageIcon: sb.handLuggageIcon,
        })),
      });
      return acc;
    }, {} as Record<string, any[]>);

    // Create blocks from grouped seats
    Object.entries(seatsByGroup).forEach(([groupName, seats], index) => {
      // Try to parse agency info from groupName if it contains JSON
      let agencyType = "";
      let agencyName = groupName;

      if (groupName.startsWith("{") && groupName.endsWith("}")) {
        try {
          const parsed = JSON.parse(groupName);
          agencyType = parsed.agencyType || "";
          agencyName = parsed.agencyName || groupName;
        } catch (e) {
          // If parsing fails, use groupName as is
        }
      }

      allotmentBlocks.push({
        id: `block_${index}`,
        agencyType,
        agencyName,
        seats,
      });
    });

    // Get tripId and direction from the first tripFlight relation if it exists
    const tripFlight = flight.TripFlight?.[0];
    const tripId = tripFlight?.tripId || null;
    const direction = tripFlight?.direction?.toLowerCase() as
      | "aller"
      | "retour"
      | null;

    const tripName = tripFlight?.trip?.name || null;

    return {
      ...formattedFlight,
      maxHandLuggageWeight,
      maxHoldLuggageWeight,
      totalAllocatedSeats,
      allotmentBlocks: allotmentBlocks.length > 0 ? allotmentBlocks : undefined,
      allotmentAgencies:
        allotmentAgencies.length > 0 ? allotmentAgencies : undefined,
      tripId,
      direction,
      tripName,
    };
  },

  async updateFlight(id: string, data: FlightFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour modifier un vol"
      );
    }

    const existingFlight = await this.getExistingFlightForUpdate(
      id,
      user.organizationId
    );
    const flightData = this.prepareFlightData(data);

    return await db.$transaction(async (prisma) => {
      await this.updateFlightCore(prisma, id, flightData);
      await this.updateSeatPurchases(prisma, id, data.seatPurchases || []);
      await this.updatetransportClasses(
        prisma,
        id,
        existingFlight,
        data.transportClasses
      );
      await this.updatetransportOptions(
        prisma,
        id,
        existingFlight,
        data.transportOptions || []
      );
      await this.updateFlightStopovers(
        prisma,
        id,
        existingFlight,
        data.stopovers || []
      );
      await this.updatetransportAgencySeats(
        prisma,
        id,
        data.transportAgencySeats || []
      );
      // await this.updateKeyValues(
      //   prisma,
      //   existingFlight,
      //   data.responsibleAndNames || []
      // );

      return await prisma.flight.findUnique({ where: { id } });
    });
  },

  async getExistingFlightForUpdate(id: string, organizationId: string) {
    const existingFlight = await db.flight.findUnique({
      where: { id, organizationId },
      include: {
        transportClasses: true,
        transportOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
        transportAgencySeats: {
          include: {
            seatBaggages: true,
            keyValues: true,
          },
        },
        TripFlight: {
          include: {
            trip: true,
          },
        },
      },
    });

    if (!existingFlight) {
      throw new Error(
        "Vol introuvable ou vous n'avez pas les autorisations nécessaires"
      );
    }

    return existingFlight;
  },

  prepareFlightData(data: FlightFormData) {
    const {
      transportClasses,
      transportOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers,
      documents,
      seatPurchases,
      transportAgencySeats,
      responsibleAndNames,
      ...rest
    } = data;

    return {
      ...rest,
      departureDate: new Date(`${departureDate}T${departureTime}`),
      arrivalDate: new Date(`${arrivalDate}T${arrivalTime}`),
      departureTime: departureTime || null,
      arrivalTime: arrivalTime || null,
    };
  },

  // Fonction helper pour nettoyer les sièges d'agence (retirer pricePerPax)
  cleanFlightAgencySeat(seat: FlightAgencySeatFormData) {
    const { pricePerPax, ...cleanSeat } = seat;
    return cleanSeat;
  },

  // Fonction helper pour nettoyer les achats de sièges (retirer pricePerPax)
  cleanSeatPurchase(purchase: SeatPurchaseFormData) {
    const { pricePerPax, ...cleanPurchase } = purchase;
    return cleanPurchase;
  },

  async createFlightAgencySeat(
    prisma: typeof db,
    flightId: string,
    seat: Omit<FlightAgencySeatFormData, "pricePerPax">
  ) {
    const agencySeat = await prisma.flightAgencySeat.create({
      data: {
        flightId,
        seatClass: seat.seatClass,
        category: seat.category,
        basePrice: seat.basePrice,
        tax: seat.tax,
        sellingPrice: seat.sellingPrice,
        quantityBase: seat.quantityBase,
        quantityMax: seat.quantityMax,
        ageTypeId: seat.ageTypeId,
        isAllAges: seat.isAllAges,
        seatPurchaseId: seat.seatPurchaseId,
        date: seat.date ? new Date(seat.date) : null,
        currency: seat.currency || "EUR",
        allocationType: "SALE",
      },
    });

    // Créer les bagages associés si présents
    if (seat.baggages?.length > 0) {
      await this.createSeatBaggages(
        prisma,
        agencySeat.id,
        seat.baggages,
        "flightAgencySeat"
      );
    }

    return agencySeat;
  },

  async updateFlightCore(
    prisma: typeof db,
    id: string,
    flightData: Record<string, unknown>
  ) {
    // Retirer les champs qui ne peuvent pas être mis à jour directement
    const {
      transportAgencySeatsAllotment,
      allotmentBlocks,
      allotmentAgencies,
      flightAgencies,
      maxHandLuggageWeight,
      maxHoldLuggageWeight,
      totalAllocatedSeats,
      tripId,
      direction,
      tripName,
      ...updateData
    } = flightData;

    // Convertir transportMode en majuscules pour Prisma si présent
    const dataToUpdate = {
      ...updateData,
      ...(updateData.transportMode
        ? {
            transportMode: (
              updateData.transportMode as string
            )?.toUpperCase() as unknown as TransportMode,
          }
        : {}),
    };

    await prisma.flight.update({
      where: { id },
      data: dataToUpdate,
    });
  },

  async updateSeatPurchases(
    prisma: typeof db,
    flightId: string,
    seatPurchases: SeatPurchaseFormData[]
  ) {
    // Nettoyer les achats de sièges (retirer pricePerPax)
    const cleanSeatPurchases = seatPurchases.map((sp) =>
      this.cleanSeatPurchase(sp)
    );

    // Get IDs of seatPurchases that should remain
    const incomingSeatPurchaseIds = cleanSeatPurchases
      .filter((sp) => sp.id)
      .map((sp) => sp.id!);

    // Delete seatPurchases not in the incoming list
    if (incomingSeatPurchaseIds.length > 0) {
      await prisma.seatPurchase.deleteMany({
        where: {
          flightId,
          id: { notIn: incomingSeatPurchaseIds },
        },
      });
    } else {
      // If no existing seatPurchases in incoming list, delete all
      await prisma.seatPurchase.deleteMany({
        where: { flightId },
      });
    }

    // Upsert all seatPurchases
    await Promise.all(
      cleanSeatPurchases.map((sp) => {
        const incomingBaggageIds = (sp.seatBaggages || [])
          .filter((baggage) => baggage.id)
          .map((baggage) => baggage.id!);

        return prisma.seatPurchase.upsert({
          where: { id: sp.id || "new-seat-purchase" },
          create: {
            flightId,
            seatClass: sp.seatClass,
            isAllAges: sp.isAllAges,
            ageTypeId: sp.ageTypeId,
            category: sp.category,
            basePrice: sp.basePrice,
            tax: sp.tax,
            quantity: sp.quantity,
            date: sp.date ? new Date(sp.date) : null,
            currency: sp.currency || "EUR",
            baggage: sp.baggage?.length ? sp.baggage : null,
            commissions: sp.commissions?.length ? sp.commissions : null,
            order: sp.order ?? null,

            seatBaggages: {
              create: (sp.seatBaggages || []).map((baggage) => ({
                baggageType: baggage.baggageType,
                weight: baggage.weight || 0,
                isIncluded: baggage.isIncluded || false,
                price: baggage.price || 0,
                customType: baggage.customType || null,
                info: baggage.info || null,
                handLuggageIcon: baggage.handLuggageIcon || null,
              })),
            },
          },
          update: {
            seatClass: sp.seatClass,
            category: sp.category,
            basePrice: sp.basePrice,
            tax: sp.tax,
            quantity: sp.quantity,
            date: sp.date ? new Date(sp.date) : null,
            currency: sp.currency || "EUR",
            baggage: sp.baggage?.length ? sp.baggage : null,
            commissions: sp.commissions?.length ? sp.commissions : null,
            order: sp.order ?? null,
            ageTypeId: sp.ageTypeId,
            isAllAges: sp.isAllAges,
            seatBaggages: {
              // Delete baggages not in the incoming list
              ...(incomingBaggageIds.length > 0
                ? { deleteMany: { id: { notIn: incomingBaggageIds } } }
                : { deleteMany: {} }),
              // Upsert all baggages
              upsert: (sp.seatBaggages || []).map((baggage) => ({
                where: { id: baggage.id || "new-baggage" },
                create: {
                  baggageType: baggage.baggageType,
                  weight: baggage.weight || 0,
                  isIncluded: baggage.isIncluded || false,
                  price: baggage.price || 0,
                  customType: baggage.customType || null,
                  info: baggage.info || null,
                  handLuggageIcon: baggage.handLuggageIcon || null,
                },
                update: {
                  baggageType: baggage.baggageType,
                  weight: baggage.weight || 0,
                  isIncluded: baggage.isIncluded || false,
                  price: baggage.price || 0,
                  customType: baggage.customType || null,
                  info: baggage.info || null,
                  handLuggageIcon: baggage.handLuggageIcon || null,
                },
              })),
            },
          },
        });
      })
    );
  },

  async createNewSeatPurchases(
    prisma: typeof db,
    flightId: string,
    seatPurchasesToCreate: SeatPurchaseFormData[]
  ) {
    for (const sp of seatPurchasesToCreate) {
      const seatPurchase = await prisma.seatPurchase.create({
        data: {
          flightId,
          seatClass: sp.seatClass,
          isAllAges: sp.isAllAges,
          ageTypeId: sp.ageTypeId,
          category: sp.category,
          basePrice: sp.basePrice,
          tax: sp.tax,
          quantity: sp.quantity,
          date: sp.date ? new Date(sp.date) : null,
          currency: sp.currency || "EUR",
          baggage: sp.baggage?.length ? sp.baggage : null,
          commissions: sp.commissions?.length ? sp.commissions : null,
          order: sp.order ?? null,
        },
      });

      if (sp.seatBaggages?.length > 0) {
        await this.createSeatBaggages(
          prisma,
          seatPurchase.id,
          sp.seatBaggages,
          "seatPurchase"
        );
      }
    }
  },

  async createSeatBaggages(
    prisma: typeof db,
    parentId: string,
    baggages: SeatBaggageFormData[],
    parentType: "seatPurchase" | "flightAgencySeat"
  ) {
    for (const baggage of baggages) {
      const connectData =
        parentType === "seatPurchase"
          ? { seatPurchase: { connect: { id: parentId } } }
          : { flightAgencySeat: { connect: { id: parentId } } };

      await prisma.seatBaggage.create({
        data: {
          ...connectData,
          baggageType: baggage.baggageType,
          weight: baggage.weight,
          isIncluded: baggage.isIncluded,
          price: baggage.price,
          customType: baggage.customType || null,
          info: baggage.info || null,
          handLuggageIcon: baggage.handLuggageIcon || null,
        },
      });
    }
  },

  async updatetransportClasses(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    transportClasses: FlightFormData["transportClasses"]
  ) {
    const classOps = computeCrudOperations({
      existingItems: existingFlight.transportClasses,
      newItems: transportClasses,
      getNewId: (item) => item.dbId,
    });

    if (classOps.idsToDelete.length) {
      await prisma.flightClass.deleteMany({
        where: { id: { in: classOps.idsToDelete }, flightId },
      });
    }

    for (const fc of classOps.toUpdate) {
      await prisma.flightClass.update({
        where: { id: fc.dbId },
        data: {
          name: fc.name,
          availableSeats: fc.availableSeats,
          price: fc.price,
          baggageWeight: fc.baggageWeight,
        },
      });
    }

    if (classOps.toCreate.length) {
      await prisma.flightClass.createMany({
        data: classOps.toCreate.map((fc) => ({
          name: fc.name,
          availableSeats: fc.availableSeats,
          price: fc.price,
          baggageWeight: fc.baggageWeight,
          flightId,
        })),
      });
    }
  },

  async updatetransportOptions(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    transportOptions: FlightFormData["transportOptions"]
  ) {
    const optionOps = computeCrudOperations({
      existingItems: existingFlight.transportOptions,
      newItems: transportOptions,
      getNewId: (item) => item.dbId,
    });

    if (optionOps.idsToDelete.length) {
      await prisma.flightOption.deleteMany({
        where: { id: { in: optionOps.idsToDelete }, flightId },
      });
    }

    for (const fo of optionOps.toUpdate) {
      await prisma.flightOption.update({
        where: { id: fo.dbId },
        data: {
          type: fo.type,
          details: fo.details || null,
        },
      });
    }

    if (optionOps.toCreate.length) {
      await prisma.flightOption.createMany({
        data: optionOps.toCreate.map((fo) => ({
          type: fo.type,
          details: fo.details || null,
          flightId,
        })),
      });
    }
  },

  async updateFlightStopovers(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    stopovers: FlightFormData["stopovers"]
  ) {
    const stopoverOps = computeCrudOperations({
      existingItems: existingFlight.stopovers,
      newItems: stopovers,
      getNewId: (item) => item.dbId,
    });

    if (stopoverOps.idsToDelete.length) {
      await prisma.flightStopover.deleteMany({
        where: { id: { in: stopoverOps.idsToDelete }, flightId },
      });
    }

    for (const s of stopoverOps.toUpdate) {
      const depDate = new Date(`${s.departureDate}T${s.departureTime}`);
      const arrDate = new Date(`${s.arrivalDate}T${s.arrivalTime}`);

      await prisma.flightStopover.update({
        where: { id: s.dbId },
        data: {
          departureCountry: s.departureCountry,
          departureCity: s.departureCity,
          departureLocation: s.departureLocation,
          departureLocationIATA: s.departureLocationIATA || null,
          departureTerminal: s.departureTerminal || null,
          departureDate: depDate,
          departureTime: s.departureTime,
          departureInformation: s.departureInformation || null,
          arrivalCountry: s.arrivalCountry,
          arrivalCity: s.arrivalCity,
          arrivalLocation: s.arrivalLocation,
          arrivalLocationIATA: s.arrivalLocationIATA || null,
          arrivalTerminal: s.arrivalTerminal || null,
          arrivalDate: arrDate,
          arrivalTime: s.arrivalTime,
          arrivalInformation: s.arrivalInformation || null,
          hasBaggageTransfer: s.hasBaggageTransfer ?? true,
        },
      });
    }

    if (stopoverOps.toCreate.length) {
      await prisma.flightStopover.createMany({
        data: stopoverOps.toCreate.map((s) => ({
          departureCountry: s.departureCountry,
          departureCity: s.departureCity,
          departureLocation: s.departureLocation,
          departureLocationIATA: s.departureLocationIATA || null,
          departureTerminal: s.departureTerminal || null,
          departureDate: new Date(`${s.departureDate}T${s.departureTime}`),
          departureTime: s.departureTime,
          departureInformation: s.departureInformation || null,
          arrivalCountry: s.arrivalCountry,
          arrivalCity: s.arrivalCity,
          arrivalLocation: s.arrivalLocation,
          arrivalLocationIATA: s.arrivalLocationIATA || null,
          arrivalTerminal: s.arrivalTerminal || null,
          arrivalDate: new Date(`${s.arrivalDate}T${s.arrivalTime}`),
          arrivalTime: s.arrivalTime,
          arrivalInformation: s.arrivalInformation || null,
          hasBaggageTransfer: s.hasBaggageTransfer ?? true,
          flightId,
        })),
      });
    }
  },

  async updatetransportAgencySeats(
    prisma: typeof db,
    flightId: string,
    transportAgencySeats: FlightAgencySeatFormData[],
    allocationType: "sale" | "allotment" = "sale"
  ) {
    const allocationTypeUpper =
      allocationType.toUpperCase() as FlightAgencySeatAllocationType;

    // Nettoyer les sièges (retirer pricePerPax)
    const cleanSeats = transportAgencySeats.map((seat) =>
      this.cleanFlightAgencySeat(seat)
    );

    // Get IDs of transportAgencySeats that should remain
    const incomingSeatIds = cleanSeats
      .filter((seat) => seat.id)
      .map((seat) => seat.id!);

    // Upsert on flight to manage transportAgencySeats with deleteMany + upsert
    await prisma.flight.update({
      where: { id: flightId },
      data: {
        transportAgencySeats: {
          // Delete seats of this allocation type not in the incoming list
          ...(incomingSeatIds.length > 0
            ? {
                deleteMany: {
                  allocationType: allocationTypeUpper,
                  id: { notIn: incomingSeatIds },
                },
              }
            : { deleteMany: { allocationType: allocationTypeUpper } }),
          // Upsert all incoming seats
          upsert: cleanSeats.map((seat) => {
            const incomingBaggageIds = (seat.baggages || [])
              .filter((baggage) => baggage.id)
              .map((baggage) => baggage.id!);

            return {
              where: { id: seat.id || "new-agency-seat" },
              create: {
                seatClass: seat.seatClass,
                category: seat.category,
                basePrice: seat.basePrice,
                tax: seat.tax,
                sellingPrice: seat.sellingPrice,
                quantityBase: seat.quantityBase,
                quantityMax: seat.quantityMax,
                allocationType: allocationTypeUpper,
                seatPurchaseId: seat.seatPurchaseId,
                date: seat.date ? new Date(seat.date) : null,
                currency: seat.currency || "EUR",
                ageTypeId: seat.ageTypeId,
                isAllAges: seat.isAllAges,
                seatBaggages: {
                  create: (seat.baggages || []).map((baggage) => ({
                    baggageType: baggage.baggageType,
                    weight: baggage.weight || 0,
                    isIncluded: baggage.isIncluded || false,
                    price: baggage.price || 0,
                    customType: baggage.customType || null,
                    info: baggage.info || null,
                    handLuggageIcon: baggage.handLuggageIcon || null,
                  })),
                },
              },
              update: {
                seatClass: seat.seatClass,
                category: seat.category,
                basePrice: seat.basePrice,
                tax: seat.tax,
                sellingPrice: seat.sellingPrice,
                quantityBase: seat.quantityBase,
                quantityMax: seat.quantityMax,
                allocationType: allocationTypeUpper,
                seatPurchaseId: seat.seatPurchaseId,
                date: seat.date ? new Date(seat.date) : null,
                currency: seat.currency || "EUR",
                ageTypeId: seat.ageTypeId,
                isAllAges: seat.isAllAges,
                seatBaggages: {
                  // Delete baggages not in the incoming list
                  ...(incomingBaggageIds.length > 0
                    ? { deleteMany: { id: { notIn: incomingBaggageIds } } }
                    : { deleteMany: {} }),
                  // Upsert all baggages
                  upsert: (seat.baggages || []).map((baggage) => ({
                    where: { id: baggage.id || "new-baggage" },
                    create: {
                      baggageType: baggage.baggageType,
                      weight: baggage.weight || 0,
                      isIncluded: baggage.isIncluded || false,
                      price: baggage.price || 0,
                      customType: baggage.customType || null,
                      info: baggage.info || null,
                      handLuggageIcon: baggage.handLuggageIcon || null,
                    },
                    update: {
                      baggageType: baggage.baggageType,
                      weight: baggage.weight || 0,
                      isIncluded: baggage.isIncluded || false,
                      price: baggage.price || 0,
                      customType: baggage.customType || null,
                      info: baggage.info || null,
                      handLuggageIcon: baggage.handLuggageIcon || null,
                    },
                  })),
                },
              },
            };
          }),
        },
      },
    });
  },

  async updateAllotmentAgencies(
    prisma: typeof db,
    flightId: string,
    allotmentAgencies: FlightFormData["allotmentAgencies"],
    organizationId: string
  ) {
    // Nettoyer toutes les agences et leurs sièges (retirer pricePerPax)
    const cleanAllotmentAgencies =
      allotmentAgencies?.map((agency) => ({
        ...agency,
        transportAgencySeats: agency.transportAgencySeats.map((seat) =>
          this.cleanFlightAgencySeat(seat)
        ),
      })) || [];
    // Get existing allotment agencies with their seats
    const existingAgencies = await prisma.flightAgency.findMany({
      where: {
        flightId,
      },
      include: {
        transportAgencySeats: {
          where: { allocationType: "ALLOTMENT" },
          include: { seatBaggages: true },
        },
      },
    });

    // Prepare IDs for comparison
    const incomingAgencyIds = cleanAllotmentAgencies
      .filter((agency) => agency.id)
      .map((agency) => agency.id!);

    const existingAgencyIds = existingAgencies.map((agency) => agency.id);

    const newAgencies = cleanAllotmentAgencies.filter(
      (agency) => !existingAgencyIds.includes(agency.id)
    );

    const agenciesToUpdate = cleanAllotmentAgencies.filter((agency) =>
      existingAgencyIds.includes(agency.id)
    );

    // Determine agencies to delete
    const agencyIdsToDelete = existingAgencyIds.filter(
      (id) => !incomingAgencyIds.includes(id)
    );

    // Process all updates in a single flight update
    const updatedFlight = await prisma.flight.update({
      where: { id: flightId },
      data: {
        flightAgencies: {
          // Delete removed agencies
          deleteMany:
            agencyIdsToDelete.length > 0
              ? { id: { in: agencyIdsToDelete } }
              : undefined,

          // Update existing agencies
          update: agenciesToUpdate.map((agency) => {
            const existingAgency = existingAgencies.find(
              (ea) => ea.id === agency.id
            );
            const existingSeatIds =
              existingAgency?.transportAgencySeats.map((s) => s.id) || [];
            const incomingSeatIds = agency.transportAgencySeats
              .filter((s) => s.id)
              .map((s) => s.id!);

            return {
              where: { id: agency.id! },
              data: {
                agencyName: agency.agencyName,
                responsibleName: agency.responsibleName,
                responsibleRole: agency.responsibleRole,
                totalSeats: agency.totalSeats,
                hasAccess: agency.hasAccess,
                transportAgencySeats: {
                  // Delete removed seats
                  deleteMany: {
                    AND: [
                      { flightAgencyId: agency.id },
                      { allocationType: "ALLOTMENT" },
                      existingSeatIds.length > 0
                        ? {
                            id: {
                              notIn:
                                incomingSeatIds.length > 0
                                  ? incomingSeatIds
                                  : [""],
                            },
                          }
                        : {},
                    ],
                  },
                  // Create new seats
                  create: agency.transportAgencySeats
                    .filter((seat) => !existingSeatIds.includes(seat.id))
                    .map((seat) => ({
                      seatClass: seat.seatClass,
                      category: seat.category,
                      isAllAges: seat.isAllAges,
                      ageTypeId: seat.ageTypeId,
                      basePrice: seat.basePrice,
                      tax: seat.tax,
                      sellingPrice: seat.sellingPrice,
                      quantityBase: seat.quantityBase,
                      quantityMax: seat.quantityMax,
                      allocationType: "ALLOTMENT",
                      flightId: flightId,
                      date: seat.date ? new Date(seat.date) : null,
                      currency: seat.currency || "EUR",
                      seatBaggages: {
                        create: (seat.baggages || []).map((baggage) => ({
                          baggageType: baggage.baggageType,
                          weight: baggage.weight || 0,
                          isIncluded: baggage.isIncluded || false,
                          price: baggage.price || 0,
                          customType: baggage.customType || null,
                          info: baggage.info || null,
                          handLuggageIcon: baggage.handLuggageIcon || null,
                        })),
                      },
                    })),
                  // Update existing seats
                  update: agency.transportAgencySeats
                    .filter(
                      (seat) => seat.id && existingSeatIds.includes(seat.id)
                    )
                    .map((seat) => {
                      const existingSeat =
                        existingAgency?.transportAgencySeats.find(
                          (s) => s.id === seat.id
                        );
                      const existingBaggageIds =
                        existingSeat?.seatBaggages.map((b) => b.id) || [];
                      const incomingBaggageIds = (seat.baggages || [])
                        .filter((b) => b.id)
                        .map((b) => b.id!);

                      return {
                        where: { id: seat.id! },
                        data: {
                          seatClass: seat.seatClass,
                          category: seat.category,
                          isAllAges: seat.isAllAges,
                          ageTypeId: seat.ageTypeId,
                          basePrice: seat.basePrice,
                          tax: seat.tax,
                          sellingPrice: seat.sellingPrice,
                          quantityBase: seat.quantityBase,
                          quantityMax: seat.quantityMax,
                          date: seat.date ? new Date(seat.date) : null,
                          currency: seat.currency || "EUR",
                          seatBaggages: {
                            // Delete removed baggages
                            deleteMany:
                              existingBaggageIds.length > 0
                                ? {
                                    id: {
                                      notIn:
                                        incomingBaggageIds.length > 0
                                          ? incomingBaggageIds
                                          : [""],
                                    },
                                  }
                                : {},
                            // Create new baggages
                            create: (seat.baggages || [])
                              .filter((baggage) => !baggage.id)
                              .map((baggage) => ({
                                baggageType: baggage.baggageType,
                                weight: baggage.weight || 0,
                                isIncluded: baggage.isIncluded || false,
                                price: baggage.price || 0,
                                customType: baggage.customType || null,
                                info: baggage.info || null,
                                handLuggageIcon:
                                  baggage.handLuggageIcon || null,
                              })),
                            // Update existing baggages
                            update: (seat.baggages || [])
                              .filter(
                                (baggage) =>
                                  baggage.id &&
                                  existingBaggageIds.includes(baggage.id)
                              )
                              .map((baggage) => ({
                                where: { id: baggage.id! },
                                data: {
                                  baggageType: baggage.baggageType,
                                  weight: baggage.weight || 0,
                                  isIncluded: baggage.isIncluded || false,
                                  price: baggage.price || 0,
                                  customType: baggage.customType || null,
                                  info: baggage.info || null,
                                  handLuggageIcon:
                                    baggage.handLuggageIcon || null,
                                },
                              })),
                          },
                        },
                      };
                    }),
                },
              },
            };
          }),

          // Create new agencies
          create: newAgencies.map((agency) => ({
            agencyName: agency.agencyName,
            responsibleName: agency.responsibleName,
            responsibleRole: agency.responsibleRole,
            totalSeats: agency.totalSeats,
            hasAccess: agency.hasAccess,
            organizationId,
            transportAgencySeats: {
              create: agency.transportAgencySeats.map((seat) => ({
                seatClass: seat.seatClass,
                category: seat.category,
                isAllAges: seat.isAllAges,
                ageTypeId: seat.ageTypeId,
                basePrice: seat.basePrice,
                tax: seat.tax,
                sellingPrice: seat.sellingPrice,
                quantityBase: seat.quantityBase,
                quantityMax: seat.quantityMax,
                allocationType: "ALLOTMENT",
                flightId: flightId,
                date: seat.date ? new Date(seat.date) : null,
                currency: seat.currency || "EUR",
                seatBaggages: {
                  create: (seat.baggages || []).map((baggage) => ({
                    baggageType: baggage.baggageType,
                    weight: baggage.weight || 0,
                    isIncluded: baggage.isIncluded || false,
                    price: baggage.price || 0,
                    customType: baggage.customType || null,
                    info: baggage.info || null,
                    handLuggageIcon: baggage.handLuggageIcon || null,
                  })),
                },
              })),
            },
          })),
        },
      },
    });
  },

  async updateFlightSeatsOnly(
    flightId: string,
    data: {
      seatPurchases: FlightFormData["seatPurchases"];
      transportAgencySeats: FlightFormData["transportAgencySeats"];
      transportAgencySeatsAllotment?: FlightFormData["transportAgencySeatsAllotment"];
      allotmentBlocks?: FlightFormData["allotmentBlocks"];
      allotmentAgencies?: FlightFormData["allotmentAgencies"];
    }
  ) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error("Vous devez être connecté et associé à une organisation");
    }

    await db.$transaction(async (prisma) => {
      if (data.seatPurchases) {
        await this.updateSeatPurchases(prisma, flightId, data.seatPurchases);
      }

      if (data.transportAgencySeats) {
        await this.updatetransportAgencySeats(
          prisma,
          flightId,
          data.transportAgencySeats,
          "sale"
        );
      }

      // Handle new allotmentAgencies format with FlightAgency
      if (data.allotmentAgencies && data.allotmentAgencies.length > 0) {
        await this.updateAllotmentAgencies(
          prisma,
          flightId,
          data.allotmentAgencies,
          user.organizationId
        );
      } else if (data.allotmentBlocks && data.allotmentBlocks.length > 0) {
        // Handle allotmentBlocks format
        const allAllotmentSeats = data.allotmentBlocks.flatMap(
          (block, blockIndex) =>
            block.seats.map((seat, seatIndex) => ({
              ...seat,
              // Store agency info as JSON in groupName
              groupName: JSON.stringify({
                agencyType: block.agencyType,
                agencyName: block.agencyName,
              }),
            }))
        );

        await this.updatetransportAgencySeats(
          prisma,
          flightId,
          allAllotmentSeats,
          "allotment"
        );
      } else if (data.transportAgencySeatsAllotment) {
        // Handle legacy format
        await this.updatetransportAgencySeats(
          prisma,
          flightId,
          data.transportAgencySeatsAllotment,
          "allotment"
        );
      }
    });

    return await this.getFlightById(flightId);
  },
};
