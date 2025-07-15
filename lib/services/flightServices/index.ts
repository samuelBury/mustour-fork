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
} from "@prisma/client";
import { computeCrudOperations } from "@/lib/utils/crud-operations";
import { BaggageType } from "@/types/seatPurchase";

type FlightWithIncludes = Prisma.FlightGetPayload<{
  include: {
    flightClasses: true;
    flightOptions: true;
    documents: true;
    stopovers: true;
    seatPurchases: {
      include: {
        seatBaggages: true;
      };
    };
    flightAgencySeats: {
      include: {
        seatBaggages: true;
        keyValues: true;
      };
    };
  };
}>;

type SeatPurchaseFormData = FlightFormData["seatPurchases"][0];
type FlightAgencySeatFormData = FlightFormData["flightAgencySeats"][0];
type SeatBaggageFormData = SeatPurchaseFormData["seatBaggages"][0];
type KeyValueFormData = FlightFormData["responsibleAndNames"][0];

export const flightService = {
  async createFlight(data: FlightFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour créer un vol"
      );
    }

    const {
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers,
      documents,
      seatPurchases,
      flightAgencySeats,
      responsibleAndNames,
      id,
      ...flightData
    } = data;

    const createdFlight = await db.$transaction(async (prisma) => {
      const flight = await prisma.flight.create({
        data: {
          ...flightData,
          reference: `${flightData.departureAirportIATA}-${flightData.arrivalAirportIATA}-${departureDate}`,
          departureDate: new Date(`${departureDate}T${departureTime}`),
          arrivalDate: new Date(`${arrivalDate}T${arrivalTime}`),
          departureTime: departureTime || null,
          arrivalTime: arrivalTime || null,
          organization: {
            connect: { id: user.organizationId },
          },
        },
      });

      if (flightClasses?.length) {
        await prisma.flightClass.createMany({
          data: flightClasses.map((fc) => ({
            name: fc.name,
            availableSeats: fc.availableSeats,
            price: fc.price,
            baggageWeight: fc.baggageWeight,
            flightId: flight.id,
          })),
        });
      }

      if (flightOptions?.length) {
        await prisma.flightOption.createMany({
          data: flightOptions.map((fo) => ({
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
            departureAirport: s.departureAirport,
            departureAirportIATA: s.departureAirportIATA || null,
            departureTerminal: s.departureTerminal || null,
            departureDate: new Date(`${s.departureDate}T${s.departureTime}`),
            departureTime: s.departureTime,
            departureInformation: s.departureInformation || null,
            arrivalCountry: s.arrivalCountry,
            arrivalCity: s.arrivalCity,
            arrivalAirport: s.arrivalAirport,
            arrivalAirportIATA: s.arrivalAirportIATA || null,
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
        await this.createNewSeatPurchases(prisma, flight.id, seatPurchases);
      }

      if (flightAgencySeats?.length) {
        for (const seat of flightAgencySeats) {
          await this.createFlightAgencySeat(prisma, flight.id, seat);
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

    return createdFlight;
  },

  async getFlightsByOrganization(skip: number, take: number) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) return [];

    const flights = await db.flight.findMany({
      where: { organizationId: user.organizationId },
      include: { flightClasses: true, flightOptions: true },
      orderBy: { departureDate: "asc" },
      skip,
      take,
    });

    return flights.map((flight) => ({
      ...flight,
      flightClasses: flight.flightClasses.map((fc) => ({
        ...fc,
        dbId: fc.id,
      })),
      flightOptions: flight.flightOptions.map((fo) => ({
        ...fo,
        dbId: fo.id,
      })),
    }));
  },

  async getFlightById(id: string): Promise<FlightWithMaxBaggageWeight | null> {
    const flight = await db.flight.findUnique({
      where: { id },
      include: {
        flightClasses: true,
        flightOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
        flightAgencySeats: {
          include: {
            seatBaggages: true,
          },
        },
        flightAgencies: {
          include: {
            flightAgencySeats: true,
            flightClients: true,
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
        flightAgencySeats: agency.flightAgencySeats.map(
          (seat: FlightAgencySeat) => ({
            ...seat,
          })
        ),
      })),
      flightAgencySeats: flight.flightAgencySeats.map((seat) => ({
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
          flightAgencySeats: agency.flightAgencySeats,
          flightClients: agency.flightClients,
        })
      ),
    });

    // Reconstruct allotment blocks from flightAgencySeats
    const allotmentBlocks = [];
    const allotmentSeats = flight.flightAgencySeats.filter(
      (seat) => seat.allocationType === "ALLOTMENT"
    );

    // Group seats by groupName
    const seatsByGroup = allotmentSeats.reduce((acc, seat) => {
      const groupName = seat.groupName || "default";
      if (!acc[groupName]) acc[groupName] = [];
      acc[groupName].push({
        id: seat.id,
        clientType: seat.clientType as any,
        seatClass: seat.seatClass as any,
        category: seat.category as any,
        basePrice: seat.basePrice,
        airportTax: seat.airportTax,
        sellingPrice: seat.sellingPrice,
        quantity: seat.quantity,
        quotaMode: seat.quotaMode as any,
        baggages: seat.seatBaggages.map((sb) => ({
          id: sb.id,
          baggageType: sb.baggageType as any,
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

    return {
      ...formattedFlight,
      maxHandLuggageWeight,
      maxHoldLuggageWeight,
      totalAllocatedSeats,
      allotmentBlocks: allotmentBlocks.length > 0 ? allotmentBlocks : undefined,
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
      await this.updateSeatPurchases(
        prisma,
        id,
        existingFlight,
        data.seatPurchases || []
      );
      await this.updateFlightClasses(
        prisma,
        id,
        existingFlight,
        data.flightClasses
      );
      await this.updateFlightOptions(
        prisma,
        id,
        existingFlight,
        data.flightOptions || []
      );
      await this.updateFlightStopovers(
        prisma,
        id,
        existingFlight,
        data.stopovers || []
      );
      await this.updateFlightAgencySeats(
        prisma,
        id,
        existingFlight,
        data.flightAgencySeats || []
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
        flightClasses: true,
        flightOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
        flightAgencySeats: {
          include: {
            seatBaggages: true,
            keyValues: true,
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
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers,
      documents,
      seatPurchases,
      flightAgencySeats,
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

  async updateFlightCore(
    prisma: typeof db,
    id: string,
    flightData: Record<string, unknown>
  ) {
    await prisma.flight.update({
      where: { id },
      data: flightData,
    });
  },

  async updateSeatPurchases(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    seatPurchases: SeatPurchaseFormData[]
  ) {
    const seatPurchaseOps = computeCrudOperations({
      existingItems: existingFlight.seatPurchases,
      newItems: seatPurchases,
      sortFn: (a, b) => (a.order ?? 0) - (b.order ?? 0),
    });

    await this.deleteSeatPurchases(
      prisma,
      flightId,
      seatPurchaseOps.idsToDelete
    );
    await this.updateExistingSeatPurchases(
      prisma,
      existingFlight,
      seatPurchaseOps.toUpdate
    );
    await this.createNewSeatPurchases(
      prisma,
      flightId,
      seatPurchaseOps.toCreate
    );
  },

  async deleteSeatPurchases(
    prisma: typeof db,
    flightId: string,
    idsToDelete: string[]
  ) {
    if (!idsToDelete.length) return;

    const seatsToDelete = await prisma.flightAgencySeat.findMany({
      where: { seatPurchaseId: { in: idsToDelete } },
    });

    const updates = seatsToDelete.reduce((acc, seat) => {
      if (seat.quantity) {
        acc[seat.flightAgencyId] =
          (acc[seat.flightAgencyId] || 0) + seat.quantity;
      }
      return acc;
    }, {} as Record<string, number>);

    for (const [flightAgencyId, decrementQuantity] of Object.entries(updates)) {
      await prisma.flightAgency.update({
        where: { id: flightAgencyId },
        data: { totalSeats: { decrement: decrementQuantity } },
      });
    }

    await prisma.seatPurchase.deleteMany({
      where: { id: { in: idsToDelete }, flightId },
    });
  },

  async updateExistingSeatPurchases(
    prisma: typeof db,
    existingFlight: FlightWithIncludes,
    seatPurchasesToUpdate: SeatPurchaseFormData[]
  ) {
    for (const sp of seatPurchasesToUpdate) {
      const existingSeatPurchase = existingFlight.seatPurchases.find(
        (esp) => esp.id === sp.id
      );

      await prisma.seatPurchase.update({
        where: { id: sp.id },
        data: {
          clientType: sp.clientType,
          seatClass: sp.seatClass,
          category: sp.category,
          basePrice: sp.basePrice,
          airportTax: sp.airportTax,
          quantity: sp.quantity,
          date: sp.date ? new Date(sp.date) : null,
          baggage: sp.baggage?.length ? sp.baggage : null,
          commissions: sp.commissions?.length ? sp.commissions : null,
          order: sp.order ?? null,
        },
      });

      if (sp.seatBaggages) {
        await this.updateSeatBaggages(
          prisma,
          sp.id!,
          existingSeatPurchase?.seatBaggages || [],
          sp.seatBaggages
        );
      }
    }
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
          clientType: sp.clientType,
          seatClass: sp.seatClass,
          category: sp.category,
          basePrice: sp.basePrice,
          airportTax: sp.airportTax,
          quantity: sp.quantity,
          date: sp.date ? new Date(sp.date) : null,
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

  async updateSeatBaggages(
    prisma: typeof db,
    parentId: string,
    existingBaggages: Prisma.SeatBaggageGetPayload<{}>[],
    newBaggages: SeatBaggageFormData[]
  ) {
    const baggageOps = computeCrudOperations({
      existingItems: existingBaggages,
      newItems: newBaggages,
    });

    if (baggageOps.idsToDelete.length > 0) {
      await prisma.seatBaggage.deleteMany({
        where: {
          id: { in: baggageOps.idsToDelete },
          seatPurchaseId: parentId,
        },
      });
    }

    for (const baggage of baggageOps.toUpdate) {
      console.log("baggage", JSON.stringify(baggage, null, 2));
      await prisma.seatBaggage.update({
        where: { id: baggage.id },
        data: {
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

    for (const baggage of baggageOps.toCreate) {
      await this.createSeatBaggages(
        prisma,
        parentId,
        [baggage],
        "seatPurchase"
      );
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

  async updateFlightClasses(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    flightClasses: FlightFormData["flightClasses"]
  ) {
    const classOps = computeCrudOperations({
      existingItems: existingFlight.flightClasses,
      newItems: flightClasses,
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

  async updateFlightOptions(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    flightOptions: FlightFormData["flightOptions"]
  ) {
    const optionOps = computeCrudOperations({
      existingItems: existingFlight.flightOptions,
      newItems: flightOptions,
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
          departureAirport: s.departureAirport,
          departureAirportIATA: s.departureAirportIATA || null,
          departureTerminal: s.departureTerminal || null,
          departureDate: depDate,
          departureTime: s.departureTime,
          departureInformation: s.departureInformation || null,
          arrivalCountry: s.arrivalCountry,
          arrivalCity: s.arrivalCity,
          arrivalAirport: s.arrivalAirport,
          arrivalAirportIATA: s.arrivalAirportIATA || null,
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
          departureAirport: s.departureAirport,
          departureAirportIATA: s.departureAirportIATA || null,
          departureTerminal: s.departureTerminal || null,
          departureDate: new Date(`${s.departureDate}T${s.departureTime}`),
          departureTime: s.departureTime,
          departureInformation: s.departureInformation || null,
          arrivalCountry: s.arrivalCountry,
          arrivalCity: s.arrivalCity,
          arrivalAirport: s.arrivalAirport,
          arrivalAirportIATA: s.arrivalAirportIATA || null,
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

  async updateFlightAgencySeats(
    prisma: typeof db,
    flightId: string,
    existingFlight: FlightWithIncludes,
    flightAgencySeats: FlightAgencySeatFormData[],
    allocationType: "sale" | "allotment" = "sale"
  ) {
    const allocationTypeUpper =
      allocationType.toUpperCase() as FlightAgencySeatAllocationType;

    // Filter existing seats by allocation type
    const existingSeatsOfType = existingFlight.flightAgencySeats.filter(
      (seat) => seat.allocationType === allocationTypeUpper
    );

    const agencySeatOps = computeCrudOperations({
      existingItems: existingSeatsOfType,
      newItems: flightAgencySeats,
    });

    if (agencySeatOps.idsToDelete.length) {
      await prisma.flightAgencySeat.deleteMany({
        where: {
          id: { in: agencySeatOps.idsToDelete },
          flightId,
          allocationType: allocationTypeUpper,
        },
      });
    }

    for (const seat of agencySeatOps.toUpdate) {
      await this.updateFlightAgencySeat(
        prisma,
        existingFlight,
        seat,
        allocationTypeUpper
      );
    }

    for (const seat of agencySeatOps.toCreate) {
      await this.createFlightAgencySeat(
        prisma,
        flightId,
        seat,
        allocationTypeUpper
      );
    }
  },

  async updateFlightAgencySeat(
    prisma: typeof db,
    existingFlight: FlightWithIncludes,
    seat: FlightAgencySeatFormData,
    allocationType: FlightAgencySeatAllocationType
  ) {
    await prisma.flightAgencySeat.update({
      where: { id: seat.id },
      data: {
        clientType: seat.clientType,
        seatClass: seat.seatClass,
        category: seat.category,
        basePrice: seat.basePrice,
        airportTax: seat.airportTax,
        sellingPrice: seat.sellingPrice,
        date: seat.date ? new Date(seat.date) : null,
        quantity: seat.quantity,
        allocationType: allocationType,
        quotaMode: seat.quotaMode,
        seatPurchaseId: seat.seatPurchaseId,
      },
    });

    if (seat.baggages) {
      const existingSeat = existingFlight.flightAgencySeats.find(
        (es) => es.id === seat.id
      );
      await this.updateSeatBaggagesForAgencySeat(
        prisma,
        seat.id!,
        existingSeat?.seatBaggages || [],
        seat.baggages
      );
    }
  },

  async createFlightAgencySeat(
    prisma: typeof db,
    flightId: string,
    seat: FlightAgencySeatFormData,
    allocationType: FlightAgencySeatAllocationType
  ) {
    const createdSeat = await prisma.flightAgencySeat.create({
      data: {
        flightId,
        clientType: seat.clientType,
        seatClass: seat.seatClass,
        category: seat.category,
        basePrice: seat.basePrice,
        airportTax: seat.airportTax,
        sellingPrice: seat.sellingPrice,
        quantity: seat.quantity,
        allocationType: allocationType,
        quotaMode: seat.quotaMode,
        seatPurchaseId: seat.seatPurchaseId,
        date: seat.date ? new Date(seat.date) : null,
      },
    });

    if (seat.baggages?.length > 0) {
      await this.createSeatBaggages(
        prisma,
        createdSeat.id,
        seat.baggages,
        "flightAgencySeat"
      );
    }
  },

  async updateSeatBaggagesForAgencySeat(
    prisma: typeof db,
    seatId: string,
    existingBaggages: Prisma.SeatBaggageGetPayload<{}>[],
    newBaggages: SeatBaggageFormData[]
  ) {
    const baggageOps = computeCrudOperations({
      existingItems: existingBaggages,
      newItems: newBaggages,
    });

    if (baggageOps.idsToDelete.length > 0) {
      await prisma.seatBaggage.deleteMany({
        where: {
          id: { in: baggageOps.idsToDelete },
          flightAgencySeatId: seatId,
        },
      });
    }

    for (const baggage of baggageOps.toUpdate) {
      await prisma.seatBaggage.update({
        where: { id: baggage.id },
        data: {
          baggageType: baggage.baggageType,
          weight: baggage.weight,
          isIncluded: baggage.isIncluded,
          price: baggage.price,
          handLuggageIcon: baggage.handLuggageIcon,
          customType: baggage.customType || null,
        },
      });
    }

    for (const baggage of baggageOps.toCreate) {
      await this.createSeatBaggages(
        prisma,
        seatId,
        [baggage],
        "flightAgencySeat"
      );
    }
  },

  async updateFlightSeatsOnly(
    flightId: string,
    data: {
      seatPurchases: FlightFormData["seatPurchases"];
      flightAgencySeats: FlightFormData["flightAgencySeats"];
      flightAgencySeatsAllotment?: FlightFormData["flightAgencySeatsAllotment"];
      allotmentBlocks?: FlightFormData["allotmentBlocks"];
    }
  ) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error("Vous devez être connecté et associé à une organisation");
    }

    const existingFlight = await this.getExistingFlightForUpdate(
      flightId,
      user.organizationId
    );

    await db.$transaction(async (prisma) => {
      if (data.seatPurchases) {
        await this.updateSeatPurchases(
          prisma,
          flightId,
          existingFlight,
          data.seatPurchases
        );
      }

      if (data.flightAgencySeats) {
        await this.updateFlightAgencySeats(
          prisma,
          flightId,
          existingFlight,
          data.flightAgencySeats,
          "sale"
        );
      }

      // Handle new allotmentBlocks format
      if (data.allotmentBlocks && data.allotmentBlocks.length > 0) {
        // Flatten all seats from all blocks into a single array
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

        await this.updateFlightAgencySeats(
          prisma,
          flightId,
          existingFlight,
          allAllotmentSeats,
          "allotment"
        );
      } else if (data.flightAgencySeatsAllotment) {
        // Handle legacy format
        await this.updateFlightAgencySeats(
          prisma,
          flightId,
          existingFlight,
          data.flightAgencySeatsAllotment,
          "allotment"
        );
      }
    });

    return await this.getFlightById(flightId);
  },
};
