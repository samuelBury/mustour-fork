import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { SeatPurchase, AutocarAgencySeat, SeatBaggage } from "@prisma/client";
import { AutocarFormData, AutocarWithMaxBaggageWeight } from "@/types/autocar";
import { formatAutocarData } from "@/lib/autocar/helpers";

export const autocarService = {
  async createAutocar(data: AutocarFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour créer un vol"
      );
    }

    const reference = `${data.departureCountry} - ${
      data.arrivalCountry
    } - ${new Date()}`;
    const {
      autocarClasses,
      autocarOptions,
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
    const autocar = await db.$transaction(async (prisma) => {
      // Créer le vol principal
      const createdAutocar = await prisma.autocar.create({
        data: {
          reference,
          organizationId: user.organizationId,
          ...rest,
          departureTime: departureTime || null,
          arrivalTime: arrivalTime || null,
          departureDate: departureDateFormatted,
          arrivalDate: arrivalDateFormatted,
          autocarClasses: {
            createMany: {
              data: autocarClasses.map((fc) => ({
                name: fc.name,
                availableSeats: fc.availableSeats,
                price: fc.price,
                baggageWeight: fc.baggageWeight,
              })),
            },
          },
          autocarOptions: autocarOptions
            ? {
                createMany: {
                  data: autocarOptions.map((option) => ({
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
                      departureLocation: stopover.departureLocation,
                      departureLocationIATA:
                        stopover.departureLocationIATA || null,
                      departureTerminal: stopover.departureTerminal || null,
                      departureDate: new Date(
                        `${stopover.departureDate}T${stopover.departureTime}`
                      ),
                      departureTime: stopover.departureTime,
                      departureInformation:
                        stopover.departureInformation || null,
                      arrivalCountry: stopover.arrivalCountry,
                      arrivalCity: stopover.arrivalCity,
                      arrivalLocation: stopover.arrivalLocation,
                      arrivalLocationIATA: stopover.arrivalLocationIATA || null,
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
              autocarId: createdAutocar.id,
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

      return createdAutocar;
    });

    return autocar;
  },

  async getAutocarsByOrganization(skip: number, take: number) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) return [];

    const autocars = await db.autocar.findMany({
      where: { organizationId: user.organizationId },
      include: { autocarClasses: true, autocarOptions: true },
      orderBy: { departureDate: "asc" },
      skip,
      take,
    });

    return autocars.map((autocar) => ({
      ...autocar,
      autocarClasses: autocar.autocarClasses.map((fc) => ({
        ...fc,
        dbId: fc.id,
      })),
      autocarOptions: autocar.autocarOptions.map((fo) => ({
        ...fo,
        dbId: fo.id,
      })),
    }));
  },

  async getAutocarById(
    id: string
  ): Promise<AutocarWithMaxBaggageWeight | null> {
    const autocar = await db.autocar.findUnique({
      where: { id },
      include: {
        autocarClasses: true,
        autocarOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
        autocarAgencies: {
          include: {
            autocarAgencySeats: true,
            autocarClients: true,
          },
        },
      },
    });

    if (!autocar) return null;

    let totalAllocatedSeats = 0;
    for (const agency of autocar.autocarAgencies) {
      totalAllocatedSeats += agency.totalSeats;
    }

    // Récupérer les bagages avec le poids maximum pour chaque type
    let maxHandLuggageWeight = 0;
    let maxHoldLuggageWeight = 0;

    autocar.seatPurchases.forEach((purchase) => {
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
    const autocarWithFixedBaggageTypes = {
      ...autocar,
      autocarAgencies: autocar.autocarAgencies.map((agency) => ({
        ...agency,
        autocarAgencySeats: agency.autocarAgencySeats.map(
          (seat: AutocarAgencySeat) => ({
            ...seat,
          })
        ),
      })),
      seatPurchases: autocar.seatPurchases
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

    const formattedAutocar = formatAutocarData({
      ...autocarWithFixedBaggageTypes,
      autocarAgencies: autocarWithFixedBaggageTypes.autocarAgencies.map(
        (agency) => ({
          id: agency.id,
          autocarId: agency.autocarId,
          createdAt: agency.createdAt,
          updatedAt: agency.updatedAt,
          agencyName: agency.agencyName,
          responsibleName: agency.responsibleName || "",
          responsibleRole: agency.responsibleRole || "",
          organizationId: agency.organizationId || "",
          userId: agency.userId || "",
          totalSeats: agency.totalSeats,
          hasAccess: agency.hasAccess,
          autocarAgencySeats: agency.autocarAgencySeats,
          autocarClients: agency.autocarClients,
        })
      ),
    });

    return {
      ...formattedAutocar,
      maxHandLuggageWeight,
      maxHoldLuggageWeight,
      totalAllocatedSeats,
    };
  },

  async updateAutocar(id: string, data: AutocarFormData) {
    const user = await getCurrentUser();
    if (!user || !user.organizationId) {
      throw new Error(
        "Vous devez être connecté et associé à une organisation pour modifier un vol"
      );
    }

    const existingAutocar = await db.autocar.findUnique({
      where: { id, organizationId: user.organizationId },
      include: {
        autocarClasses: true,
        autocarOptions: true,
        documents: true,
        stopovers: true,
        seatPurchases: {
          include: {
            seatBaggages: true,
          },
        },
      },
    });

    if (!existingAutocar) {
      throw new Error(
        "Vol introuvable ou vous n'avez pas les autorisations nécessaires"
      );
    }

    const {
      autocarClasses,
      autocarOptions,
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
      existingAutocar.autocarClasses.map((fc) => fc.id)
    );
    const existingOptionIds = new Set(
      existingAutocar.autocarOptions.map((fo) => fo.id)
    );
    const existingStopoverIds = new Set(
      existingAutocar.stopovers.map((s) => s.id)
    );
    const existingSeatPurchaseIds = new Set(
      existingAutocar.seatPurchases.map((sp) => sp.id)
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
      (id: string) => !seatPurchaseIdsToKeep.has(id)
    );

    const classesToCreate = autocarClasses.filter((fc) => !fc.dbId);
    const classesToUpdate = autocarClasses.filter(
      (fc) => fc.dbId && existingClassIds.has(fc.dbId)
    );
    const classIdsToKeep = new Set(classesToUpdate.map((fc) => fc.dbId));
    const classIdsToDelete = [...existingClassIds].filter(
      (id: string) => !classIdsToKeep.has(id)
    );

    const optionsToCreate = autocarOptions.filter((fo) => !fo.dbId);
    const optionsToUpdate = autocarOptions.filter(
      (fo) => fo.dbId && existingOptionIds.has(fo.dbId)
    );
    const optionIdsToKeep = new Set(optionsToUpdate.map((fo) => fo.dbId));
    const optionIdsToDelete = [...existingOptionIds].filter(
      (id: string) => !optionIdsToKeep.has(id)
    );

    const stopoversToCreate = stopovers.filter((s) => !s.dbId);
    const stopoversToUpdate = stopovers.filter(
      (s) => s.dbId && existingStopoverIds.has(s.dbId)
    );
    const stopoverIdsToKeep = new Set(stopoversToUpdate.map((s) => s.dbId));
    const stopoverIdsToDelete = [...existingStopoverIds].filter(
      (id: string) => !stopoverIdsToKeep.has(id)
    );

    const updatedAutocar = await db.$transaction(async (prisma) => {
      await prisma.autocar.update({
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
        // Récupérer les AutocarAgencySeat associés aux seatPurchases à supprimer
        const seatsToDelete = await prisma.autocarAgencySeat.findMany({
          where: {
            seatPurchaseId: { in: seatPurchaseIdsToDelete },
          },
        });

        const updates = seatsToDelete.reduce((acc, seat) => {
          if (seat.quantity) {
            acc[seat.autocarAgencyId] =
              (acc[seat.autocarAgencyId] || 0) + seat.quantity;
          }
          return acc;
        }, {} as Record<string, number>);

        for (const [autocarAgencyId, decrementQuantity] of Object.entries(
          updates
        )) {
          await prisma.autocarAgency.update({
            where: { id: autocarAgencyId },
            data: {
              totalSeats: { decrement: decrementQuantity },
            },
          });
        }

        await prisma.seatPurchase.deleteMany({
          where: { id: { in: seatPurchaseIdsToDelete }, autocarId: id },
        });
      }

      // Mettre à jour les achats de sièges existants
      for (const sp of seatPurchasesToUpdate) {
        const existingSeatPurchase = existingAutocar.seatPurchases.find(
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
            existingSeatPurchase?.seatBaggages.map((b: SeatBaggage) => b.id) ||
            [];
          const currentBaggageIds = sp.seatBaggages
            .filter((b) => b.id)
            .map((b) => b.id as string);

          // Supprimer les bagages qui ne sont plus présents
          const baggageIdsToDelete = existingBaggageIds.filter(
            (id: string) => !currentBaggageIds.includes(id)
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
            autocarId: id,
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
        await prisma.autocarClass.deleteMany({
          where: { id: { in: classIdsToDelete }, autocarId: id },
        });
      }
      for (const fc of classesToUpdate) {
        await prisma.autocarClass.update({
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
        await prisma.autocarClass.createMany({
          data: classesToCreate.map((fc) => ({
            name: fc.name,
            availableSeats: fc.availableSeats,
            price: fc.price,
            baggageWeight: fc.baggageWeight,
            autocarId: id,
          })),
        });
      }

      if (optionIdsToDelete.length) {
        await prisma.autocarOption.deleteMany({
          where: { id: { in: optionIdsToDelete }, autocarId: id },
        });
      }
      for (const fo of optionsToUpdate) {
        await prisma.autocarOption.update({
          where: { id: fo.dbId },
          data: {
            type: fo.type,
            details: fo.details || null,
          },
        });
      }
      if (optionsToCreate.length) {
        await prisma.autocarOption.createMany({
          data: optionsToCreate.map((fo) => ({
            type: fo.type,
            details: fo.details || null,
            autocarId: id,
          })),
        });
      }

      if (stopoverIdsToDelete.length) {
        await prisma.autocarStopover.deleteMany({
          where: { id: { in: stopoverIdsToDelete }, autocarId: id },
        });
      }
      for (const s of stopoversToUpdate) {
        const depDate = new Date(`${s.departureDate}T${s.departureTime}`);
        const arrDate = new Date(`${s.arrivalDate}T${s.arrivalTime}`);
        await prisma.autocarStopover.update({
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
      if (stopoversToCreate.length) {
        await prisma.autocarStopover.createMany({
          data: stopoversToCreate.map((s) => ({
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
            autocarId: id,
          })),
        });
      }

      return await prisma.autocar.findUnique({ where: { id } });
    });

    return updatedAutocar;
  },
};
