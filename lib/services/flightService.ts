import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { flightReferenceGenerator } from "@/utils/flight";
import { formatFlightData } from "@/lib/flight/helpers";
import type { FlightFormData, FlightRawData } from "@/types/flight";

export const flightService = {
  async createFlight(data: FlightFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour créer un vol"
      );
    }

    const reference = flightReferenceGenerator(data);
    const {
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers = [],
      documents = [],
      flightAgencies = [],
      ...rest
    } = data;

    const departureDateFormatted = new Date(
      `${departureDate}T${departureTime}`
    );
    const arrivalDateFormatted = new Date(`${arrivalDate}T${arrivalTime}`);

    const flight = await db.$transaction(async (prisma) => {
      return await prisma.flight.create({
        data: {
          reference,
          organizationId: user.organizationId,
          ...rest,
          departureTime: departureTime || null,
          arrivalTime: arrivalTime || null,
          departureDate: departureDateFormatted,
          arrivalDate: arrivalDateFormatted,
          flightClasses: {
            createMany: {
              data: flightClasses.map((fc) => ({
                name: fc.name,
                availableSeats: fc.availableSeats,
                price: fc.price,
                baggageWeight: fc.baggageWeight,
              })),
            },
          },
          flightOptions: flightOptions
            ? {
                createMany: {
                  data: flightOptions.map((option) => ({
                    type: option.type,
                    details: option.details || null,
                  })),
                },
              }
            : undefined,
          stopovers:
            stopovers.length > 0
              ? {
                  createMany: {
                    data: stopovers.map((stopover) => ({
                      departureCountry: stopover.departureCountry,
                      departureCity: stopover.departureCity,
                      departureAirport: stopover.departureAirport,
                      departureAirportIATA:
                        stopover.departureAirportIATA || null,
                      departureTerminal: stopover.departureTerminal || null,
                      departureDate: new Date(
                        `${stopover.departureDate}T${stopover.departureTime}`
                      ),
                      departureTime: stopover.departureTime,
                      departureInformation:
                        stopover.departureInformation || null,
                      arrivalCountry: stopover.arrivalCountry,
                      arrivalCity: stopover.arrivalCity,
                      arrivalAirport: stopover.arrivalAirport,
                      arrivalAirportIATA: stopover.arrivalAirportIATA || null,
                      arrivalTerminal: stopover.arrivalTerminal || null,
                      arrivalDate: new Date(
                        `${stopover.arrivalDate}T${stopover.arrivalTime}`
                      ),
                      arrivalTime: stopover.arrivalTime,
                      arrivalInformation: stopover.arrivalInformation || null,
                      hasBaggageTransfer: stopover.hasBaggageTransfer ?? true,
                    })),
                  },
                }
              : undefined,
        },
      });
    });

    return flight;
  },

  async getFlightsByOrganization() {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) return [];

    const flights = await db.flight.findMany({
      where: { organizationId: user.organizationId },
      include: { flightClasses: true, flightOptions: true },
      orderBy: { departureDate: "asc" },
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

  async getFlightById(id: string): Promise<FlightRawData | null> {
    const flight = await db.flight.findUnique({
      where: { id },
      include: {
        flightClasses: true,
        flightOptions: true,
        documents: true,
        stopovers: true,
        flightAgencies: {
          include: {
            flightAgencySeats: {
              include: { flightClass: true },
            },
            flightClients: true,
          },
        },
      },
    });

    if (!flight) return null;

    let totalAllocatedSeats = 0;
    for (const agency of flight.flightAgencies) {
      for (const seat of agency.flightAgencySeats) {
        totalAllocatedSeats += seat.seatCount;
      }
    }

    const formattedFlight = formatFlightData(flight);
    return { ...formattedFlight, totalAllocatedSeats };
  },

  async updateFlight(id: string, data: FlightFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour modifier un vol"
      );
    }

    const existingFlight = await db.flight.findUnique({
      where: { id, organizationId: user.organizationId },
      include: {
        flightClasses: true,
        flightOptions: true,
        documents: true,
        stopovers: true,
      },
    });

    if (!existingFlight) {
      throw new Error(
        "Vol introuvable ou vous n'avez pas les autorisations nécessaires"
      );
    }

    const {
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      stopovers = [],
      documents = [],
      flightAgencies = [],
      ...rest
    } = data;

    const departureDateTime = new Date(`${departureDate}T${departureTime}`);
    const arrivalDateTime = new Date(`${arrivalDate}T${arrivalTime}`);

    // Calculer les différences pour les classes, options et escales
    const existingClassIds = new Set(
      existingFlight.flightClasses.map((fc) => fc.id)
    );
    const existingOptionIds = new Set(
      existingFlight.flightOptions.map((fo) => fo.id)
    );
    const existingStopoverIds = new Set(
      existingFlight.stopovers.map((s) => s.id)
    );

    const classesToCreate = flightClasses.filter((fc) => !fc.dbId);
    const classesToUpdate = flightClasses.filter(
      (fc) => fc.dbId && existingClassIds.has(fc.dbId)
    );
    const classIdsToKeep = new Set(classesToUpdate.map((fc) => fc.dbId));
    const classIdsToDelete = [...existingClassIds].filter(
      (id) => !classIdsToKeep.has(id)
    );

    const optionsToCreate = flightOptions.filter((fo) => !fo.dbId);
    const optionsToUpdate = flightOptions.filter(
      (fo) => fo.dbId && existingOptionIds.has(fo.dbId)
    );
    const optionIdsToKeep = new Set(optionsToUpdate.map((fo) => fo.dbId));
    const optionIdsToDelete = [...existingOptionIds].filter(
      (id) => !optionIdsToKeep.has(id)
    );

    const stopoversToCreate = stopovers.filter((s) => !s.dbId);
    const stopoversToUpdate = stopovers.filter(
      (s) => s.dbId && existingStopoverIds.has(s.dbId)
    );
    const stopoverIdsToKeep = new Set(stopoversToUpdate.map((s) => s.dbId));
    const stopoverIdsToDelete = [...existingStopoverIds].filter(
      (id) => !stopoverIdsToKeep.has(id)
    );

    const updatedFlight = await db.$transaction(async (prisma) => {
      // Mise à jour de la fiche vol principale
      await prisma.flight.update({
        where: { id },
        data: {
          ...rest,
          departureDate: departureDateTime,
          arrivalDate: arrivalDateTime,
          departureTime: departureTime || null,
          arrivalTime: arrivalTime || null,
        },
      });

      // Gestion des classes
      if (classIdsToDelete.length) {
        await prisma.flightClass.deleteMany({
          where: { id: { in: classIdsToDelete }, flightId: id },
        });
      }
      for (const fc of classesToUpdate) {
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
      if (classesToCreate.length) {
        await prisma.flightClass.createMany({
          data: classesToCreate.map((fc) => ({
            name: fc.name,
            availableSeats: fc.availableSeats,
            price: fc.price,
            baggageWeight: fc.baggageWeight,
            flightId: id,
          })),
        });
      }

      // Gestion des options
      if (optionIdsToDelete.length) {
        await prisma.flightOption.deleteMany({
          where: { id: { in: optionIdsToDelete }, flightId: id },
        });
      }
      for (const fo of optionsToUpdate) {
        await prisma.flightOption.update({
          where: { id: fo.dbId },
          data: {
            type: fo.type,
            details: fo.details || null,
          },
        });
      }
      if (optionsToCreate.length) {
        await prisma.flightOption.createMany({
          data: optionsToCreate.map((fo) => ({
            type: fo.type,
            details: fo.details || null,
            flightId: id,
          })),
        });
      }

      // Gestion des escales
      if (stopoverIdsToDelete.length) {
        await prisma.flightStopover.deleteMany({
          where: { id: { in: stopoverIdsToDelete }, flightId: id },
        });
      }
      for (const s of stopoversToUpdate) {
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
      if (stopoversToCreate.length) {
        await prisma.flightStopover.createMany({
          data: stopoversToCreate.map((s) => ({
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
            flightId: id,
          })),
        });
      }

      return await prisma.flight.findUnique({ where: { id } });
    });

    return updatedFlight;
  },
};
