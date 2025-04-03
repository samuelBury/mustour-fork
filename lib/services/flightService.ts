import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { flightReferenceGenerator } from "@/utils/flight";
import { formatFlightData } from "@/lib/flight/helpers";
import type {
  FlightFormData,
  FlightWithMaxBaggageWeight,
} from "@/types/flight";
import { SeatPurchase, FlightAgencySeat } from "@prisma/client";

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
      seatPurchases = [],
      ...rest
    } = data;

    const departureDateFormatted = new Date(
      `${departureDate}T${departureTime}`
    );
    const arrivalDateFormatted = new Date(`${arrivalDate}T${arrivalTime}`);

    const flight = await db.$transaction(async (prisma) => {
      // Créer le vol principal
      const createdFlight = await prisma.flight.create({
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

      // Créer les achats de sièges et leurs bagages
      if (seatPurchases?.length > 0) {
        // Trier les achats par ordre avant de les créer
        const sortedPurchases = [...seatPurchases].sort((a, b) => {
          const orderA = a.order ?? 0;
          const orderB = b.order ?? 0;
          return orderA - orderB;
        });

        for (const purchase of sortedPurchases) {
          // Créer l'achat de siège
          const seatPurchase = await prisma.seatPurchase.create({
            data: {
              flightId: createdFlight.id,
              clientType: purchase.clientType,
              seatClass: purchase.seatClass,
              category: purchase.category,
              basePrice: purchase.basePrice,
              airportTax: purchase.airportTax,
              quantity: purchase.quantity,
              date: purchase.date ? new Date(purchase.date) : null,
              baggage: purchase.baggage?.length ? purchase.baggage : null,
              commissions: purchase.commissions?.length
                ? purchase.commissions
                : null,
              // Enregistrer l'ordre
              order: purchase.order ?? null,
            },
          });

          // Créer les bagages associés
          if (purchase.seatBaggages?.length > 0) {
            for (const baggage of purchase.seatBaggages) {
              await prisma.seatBaggage.create({
                data: {
                  seatPurchaseId: seatPurchase.id,
                  baggageType: baggage.baggageType,
                  weight: baggage.weight,
                  isIncluded: baggage.isIncluded,
                  price: baggage.price,
                  customType: baggage.customType || null,
                },
              });
            }
          }
        }
      }

      return createdFlight;
    });

    return flight;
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
      seatPurchases: flight.seatPurchases
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((purchase) => ({
          ...purchase,
          seatBaggages: purchase.seatBaggages.map((baggage) => ({
            ...baggage,
            baggageType: baggage.baggageType as
              | "handLuggage"
              | "holdLuggage"
              | "musical"
              | "custom",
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

    return {
      ...formattedFlight,
      maxHandLuggageWeight,
      maxHoldLuggageWeight,
      totalAllocatedSeats,
    };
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
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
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
      seatPurchases = [],
      ...rest
    } = data;

    const departureDateTime = new Date(`${departureDate}T${departureTime}`);
    const arrivalDateTime = new Date(`${arrivalDate}T${arrivalTime}`);

    const existingClassIds = new Set(
      existingFlight.flightClasses.map((fc) => fc.id)
    );
    const existingOptionIds = new Set(
      existingFlight.flightOptions.map((fo) => fo.id)
    );
    const existingStopoverIds = new Set(
      existingFlight.stopovers.map((s) => s.id)
    );
    const existingSeatPurchaseIds = new Set(
      existingFlight.seatPurchases.map((sp) => sp.id)
    );

    // Trier les achats de sièges par ordre
    const sortedSeatPurchases = [...seatPurchases].sort((a, b) => {
      const orderA = a.order ?? 0;
      const orderB = b.order ?? 0;
      return orderA - orderB;
    });

    const seatPurchasesToCreate = sortedSeatPurchases.filter((sp) => !sp.id);
    const seatPurchasesToUpdate = sortedSeatPurchases.filter(
      (sp) => sp.id && existingSeatPurchaseIds.has(sp.id)
    );
    const seatPurchaseIdsToKeep = new Set(
      seatPurchasesToUpdate.map((sp) => sp.id)
    );
    const seatPurchaseIdsToDelete = Array.from(existingSeatPurchaseIds).filter(
      (id) => !seatPurchaseIdsToKeep.has(id)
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

      // Supprimer les achats de sièges à supprimer (cela supprimera aussi les bagages associés)
      if (seatPurchaseIdsToDelete.length) {
        // Récupérer les FlightAgencySeat associés aux seatPurchases à supprimer
        const seatsToDelete = await prisma.flightAgencySeat.findMany({
          where: {
            seatPurchaseId: { in: seatPurchaseIdsToDelete },
          },
        });

        // Regrouper par flightAgencyId pour calculer la quantité totale à décrémenter pour chaque agence
        const updates = seatsToDelete.reduce((acc, seat) => {
          if (seat.quantity) {
            acc[seat.flightAgencyId] =
              (acc[seat.flightAgencyId] || 0) + seat.quantity;
          }
          return acc;
        }, {} as Record<string, number>);

        // Mettre à jour chaque FlightAgency en décrémentant totalSeats
        for (const [flightAgencyId, decrementQuantity] of Object.entries(
          updates
        )) {
          await prisma.flightAgency.update({
            where: { id: flightAgencyId },
            data: {
              totalSeats: { decrement: decrementQuantity },
            },
          });
        }

        // Supprimer les achats de sièges (ce qui supprimera aussi en cascade les FlightAgencySeat)
        await prisma.seatPurchase.deleteMany({
          where: { id: { in: seatPurchaseIdsToDelete }, flightId: id },
        });
      }

      // Mettre à jour les achats de sièges existants
      for (const sp of seatPurchasesToUpdate) {
        const existingSeatPurchase = existingFlight.seatPurchases.find(
          (esp: SeatPurchase) => esp.id === sp.id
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
            order: sp.order ?? null, // Mettre à jour l'ordre
          },
        });

        // Gérer les bagages associés à l'achat de siège
        if (sp.seatBaggages) {
          // Obtenir les IDs des bagages actuels pour cette achat
          const existingBaggageIds =
            existingSeatPurchase?.seatBaggages.map((b) => b.id) || [];
          const currentBaggageIds = sp.seatBaggages
            .filter((b) => b.id)
            .map((b) => b.id as string);

          // Supprimer les bagages qui ne sont plus présents
          const baggageIdsToDelete = existingBaggageIds.filter(
            (id) => !currentBaggageIds.includes(id)
          );

          if (baggageIdsToDelete.length > 0) {
            await prisma.seatBaggage.deleteMany({
              where: {
                id: { in: baggageIdsToDelete },
                seatPurchaseId: sp.id,
              },
            });
          }

          // Mettre à jour les bagages existants et ajouter les nouveaux
          for (const baggage of sp.seatBaggages) {
            if (baggage.id) {
              // Mettre à jour un bagage existant
              await prisma.seatBaggage.update({
                where: { id: baggage.id },
                data: {
                  baggageType: baggage.baggageType,
                  weight: baggage.weight,
                  isIncluded: baggage.isIncluded,
                  price: baggage.price,
                  customType: baggage.customType || null,
                },
              });
            } else {
              // Créer un nouveau bagage
              await prisma.seatBaggage.create({
                data: {
                  seatPurchaseId: sp.id as string,
                  baggageType: baggage.baggageType,
                  weight: baggage.weight,
                  isIncluded: baggage.isIncluded,
                  price: baggage.price,
                  customType: baggage.customType || null,
                },
              });
            }
          }
        }
      }

      // Créer les nouveaux achats de sièges
      for (const sp of seatPurchasesToCreate) {
        // Créer l'achat de siège
        const seatPurchase = await prisma.seatPurchase.create({
          data: {
            flightId: id,
            clientType: sp.clientType,
            seatClass: sp.seatClass,
            category: sp.category,
            basePrice: sp.basePrice,
            airportTax: sp.airportTax,
            quantity: sp.quantity,
            date: sp.date ? new Date(sp.date) : null,
            baggage: sp.baggage?.length ? sp.baggage : null,
            commissions: sp.commissions?.length ? sp.commissions : null,
            order: sp.order ?? null, // Enregistrer l'ordre
          },
        });

        // Créer les bagages associés
        if (sp.seatBaggages?.length > 0) {
          for (const baggage of sp.seatBaggages) {
            await prisma.seatBaggage.create({
              data: {
                seatPurchaseId: seatPurchase.id,
                baggageType: baggage.baggageType,
                weight: baggage.weight,
                isIncluded: baggage.isIncluded,
                price: baggage.price,
                customType: baggage.customType || null,
              },
            });
          }
        }
      }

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
