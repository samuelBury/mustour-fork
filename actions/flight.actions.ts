"use server";

import { db } from "@/lib/database/db";
import { FlightFormData, FlightRawData } from "@/types/flight";
import { getCurrentUser } from "@/lib/lucia";
import { revalidatePath } from "next/cache";
import { logger } from "@/utils/logger";
import {
  deleteDocument,
  uploadDocument,
} from "@/lib/storageUtilities/documents";
import { formatFlightData } from "@/lib/flight/helpers";
import { FlightClass, FlightOption, FlightStopover } from "@prisma/client";
interface CreateFlightResponse {
  success: boolean;
  error?: string;
  flightId?: string;
}

interface FlightResponse {
  success: boolean;
  error?: string;
  flight?: FlightFormData;
}

export async function createFlight(
  data: FlightFormData
): Promise<CreateFlightResponse> {
  try {
    const user = await getCurrentUser();

    if (!user || !user.organizationId) {
      return {
        success: false,
        error:
          "Vous devez être connecté et associé à une organisation pour créer un vol",
      };
    }

    const reference = generateFlightReference(data);

    const {
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      documents = [],
      flightAgencies = [],
      stopovers = [],
      ...rest
    } = data;

    const departureDateFormatted = new Date(
      `${departureDate}T${departureTime}`
    );
    const arrivalDateFormatted = new Date(`${arrivalDate}T${arrivalTime}`);

    const flight = await db.$transaction(async (prisma) => {
      const newFlight = await prisma.flight.create({
        data: {
          reference,
          organizationId: user.organizationId,
          ...rest,
          departureTime: departureTime ? departureTime : null,
          arrivalTime: arrivalTime ? arrivalTime : null,
          departureDate: departureDateFormatted,
          arrivalDate: arrivalDateFormatted,

          flightClasses: {
            createMany: {
              data: flightClasses.map((flightClass) => ({
                name: flightClass.name,
                availableSeats: flightClass.availableSeats,
                price: flightClass.price,
                baggageWeight: flightClass.baggageWeight,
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
            stopovers && stopovers.length > 0
              ? {
                  createMany: {
                    data: stopovers.map((stopover) => {
                      const stopoverDepartureFormatted = new Date(
                        `${stopover.departureDate}T${stopover.departureTime}`
                      );
                      const stopoverArrivalFormatted = new Date(
                        `${stopover.arrivalDate}T${stopover.arrivalTime}`
                      );

                      return {
                        departureCountry: stopover.departureCountry,
                        departureCity: stopover.departureCity,
                        departureAirport: stopover.departureAirport,
                        departureAirportIATA:
                          stopover.departureAirportIATA || null,
                        departureTerminal: stopover.departureTerminal || null,
                        departureDate: stopoverDepartureFormatted,
                        departureTime: stopover.departureTime,
                        departureInformation:
                          stopover.departureInformation || null,
                        arrivalCountry: stopover.arrivalCountry,
                        arrivalCity: stopover.arrivalCity,
                        arrivalAirport: stopover.arrivalAirport,
                        arrivalAirportIATA: stopover.arrivalAirportIATA || null,
                        arrivalTerminal: stopover.arrivalTerminal || null,
                        arrivalDate: stopoverArrivalFormatted,
                        arrivalTime: stopover.arrivalTime,
                        arrivalInformation: stopover.arrivalInformation || null,
                        hasBaggageTransfer: stopover.hasBaggageTransfer || true,
                      };
                    }),
                  },
                }
              : undefined,
        },
      });

      return newFlight;
    });

    if (documents.length > 0) {
      await Promise.all(
        documents.map(async (doc) => {
          if (
            doc.url &&
            doc.url.startsWith("blob:") &&
            doc.file instanceof File
          ) {
            await uploadDocument({
              file: doc.file,
              entityId: flight.id,
              entityType: "flight",
              createdBy: user.id,
            });
          }
        })
      );
    }

    revalidatePath("/dashboard/flight");

    return {
      success: true,
      flightId: flight.id,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la création du vol",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la création du vol",
    };
  }
}

export async function getFlightsByOrganization() {
  try {
    const user = await getCurrentUser();

    if (!user || !user.organizationId) {
      return [];
    }

    const flights = await db.flight.findMany({
      where: {
        organizationId: user.organizationId,
      },
      include: {
        flightClasses: true,
        flightOptions: true,
      },
      orderBy: {
        departureDate: "asc",
      },
    });

    const flightsWithDbId = flights.map((flight) => ({
      ...flight,
      flightClasses: flight.flightClasses.map((flightClass) => ({
        ...flightClass,
        dbId: flightClass.id,
      })),
      flightOptions: flight.flightOptions.map((flightOption) => ({
        ...flightOption,
        dbId: flightOption.id,
      })),
    }));
    return flightsWithDbId;
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des vols",
      context: error,
    }).error();
    return [];
  }
}

export async function getFlightById(id: string): Promise<FlightRawData | null> {
  try {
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
              include: {
                flightClass: true,
              },
            },
            flightClients: true,
          },
        },
      },
    });

    if (flight) {
      // Calcul des sièges alloués aux agences
      let totalAllocatedSeats = 0;

      // Parcourir toutes les agences et leurs sièges alloués
      for (const agency of flight.flightAgencies) {
        for (const seat of agency.flightAgencySeats) {
          totalAllocatedSeats += seat.seatCount;
        }
      }

      // Ajouter cette information au vol
      const formattedFlight = formatFlightData(flight);
      const flightWithAllocatedSeats = {
        ...formattedFlight,
        totalAllocatedSeats,
      };

      return flightWithAllocatedSeats;
    }
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération du vol",
      context: error,
    }).error();
    return null;
  }
}

function generateFlightReference(data: FlightFormData): string {
  const airline = data.airline.substring(0, 3).toUpperCase();
  const flightNumber = data.flightNumber.padStart(4, "0");
  const departureDate = new Date(data.departureDate);
  const day = departureDate.getDate().toString().padStart(2, "0");
  const month = (departureDate.getMonth() + 1).toString().padStart(2, "0");
  const year = departureDate.getFullYear().toString().slice(-2);

  return `${airline}${flightNumber}-${day}${month}${year}-${new Date()}`;
}

export async function updateFlight(
  id: string,
  data: FlightFormData,
  documentsToDelete: string[]
): Promise<FlightResponse> {
  try {
    const user = await getCurrentUser();

    if (!user || !user.organizationId) {
      return {
        success: false,
        error:
          "Vous devez être connecté et associé à une organisation pour modifier un vol",
      };
    }

    const existingFlight = await db.flight.findUnique({
      where: {
        id,
        organizationId: user.organizationId,
      },
      include: {
        flightClasses: true,
        flightOptions: true,
        documents: true,
        stopovers: true,
      },
    });

    if (!existingFlight) {
      return {
        success: false,
        error:
          "Vol introuvable ou vous n'avez pas les autorisations nécessaires",
      };
    }

    const {
      flightClasses,
      flightOptions,
      departureDate,
      arrivalDate,
      departureTime,
      arrivalTime,
      documents = [],
      flightAgencies = [],
      stopovers = [],
      ...rest
    } = data;

    const departureDateTime = new Date(`${departureDate}T${departureTime}`);
    const arrivalDateTime = new Date(`${arrivalDate}T${arrivalTime}`);

    const existingClassIds = new Set(
      existingFlight.flightClasses.map((fc: FlightClass) => fc.id)
    );
    const existingOptionIds = new Set(
      existingFlight.flightOptions.map((fo: FlightOption) => fo.id)
    );
    const existingStopoverIds = new Set(
      existingFlight.stopovers.map((s: FlightStopover) => s.id)
    );

    const classesToCreate = flightClasses.filter((fc) => !fc.dbId);
    const classesToUpdate = flightClasses.filter(
      (fc) => fc.dbId && existingClassIds.has(fc.dbId)
    );
    const classIdsToKeep = new Set(classesToUpdate.map((fc) => fc.dbId));
    const classIdsToDelete = [...existingClassIds].filter(
      (id: string) => !classIdsToKeep.has(id)
    );

    const optionsToCreate = flightOptions.filter((fo) => !fo.dbId);
    const optionsToUpdate = flightOptions.filter(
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

    await db.$transaction(async (prisma) => {
      const updatedFlight = await prisma.flight.update({
        where: { id },
        data: {
          ...rest,
          departureDate: departureDateTime,
          arrivalDate: arrivalDateTime,
          departureTime: departureTime ? departureTime : null,
          arrivalTime: arrivalTime ? arrivalTime : null,
        },
      });

      if (
        classIdsToDelete.length > 0 &&
        Array.isArray(classIdsToDelete) &&
        classIdsToDelete.every((id) => typeof id === "string")
      ) {
        await prisma.flightClass.deleteMany({
          where: {
            id: { in: classIdsToDelete as string[] },
            flightId: id,
          },
        });
      }

      for (const classToUpdate of classesToUpdate) {
        await prisma.flightClass.update({
          where: { id: classToUpdate.dbId },
          data: {
            name: classToUpdate.name,
            availableSeats: classToUpdate.availableSeats,
            price: classToUpdate.price,
            baggageWeight: classToUpdate.baggageWeight,
          },
        });
      }

      if (classesToCreate.length > 0) {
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

      if (
        optionIdsToDelete.length > 0 &&
        Array.isArray(optionIdsToDelete) &&
        optionIdsToDelete.every((id) => typeof id === "string")
      ) {
        await prisma.flightOption.deleteMany({
          where: {
            id: { in: optionIdsToDelete as string[] },
            flightId: id,
          },
        });
      }

      for (const optionToUpdate of optionsToUpdate) {
        await prisma.flightOption.update({
          where: { id: optionToUpdate.dbId },
          data: {
            type: optionToUpdate.type,
            details: optionToUpdate.details || null,
          },
        });
      }

      if (optionsToCreate.length > 0) {
        await prisma.flightOption.createMany({
          data: optionsToCreate.map((fo) => ({
            type: fo.type,
            details: fo.details || null,
            flightId: id,
          })),
        });
      }

      // Gestion des escales
      if (
        stopoverIdsToDelete.length > 0 &&
        Array.isArray(stopoverIdsToDelete) &&
        stopoverIdsToDelete.every((id) => typeof id === "string")
      ) {
        await prisma.flightStopover.deleteMany({
          where: {
            id: { in: stopoverIdsToDelete as string[] },
            flightId: id,
          },
        });
      }

      for (const stopoverToUpdate of stopoversToUpdate) {
        const stopoverDepartureFormatted = new Date(
          `${stopoverToUpdate.departureDate}T${stopoverToUpdate.departureTime}`
        );
        const stopoverArrivalFormatted = new Date(
          `${stopoverToUpdate.arrivalDate}T${stopoverToUpdate.arrivalTime}`
        );

        await prisma.flightStopover.update({
          where: { id: stopoverToUpdate.dbId },
          data: {
            departureCountry: stopoverToUpdate.departureCountry,
            departureCity: stopoverToUpdate.departureCity,
            departureAirport: stopoverToUpdate.departureAirport,
            departureAirportIATA: stopoverToUpdate.departureAirportIATA || null,
            departureTerminal: stopoverToUpdate.departureTerminal || null,
            departureDate: stopoverDepartureFormatted,
            departureTime: stopoverToUpdate.departureTime,
            departureInformation: stopoverToUpdate.departureInformation || null,
            arrivalCountry: stopoverToUpdate.arrivalCountry,
            arrivalCity: stopoverToUpdate.arrivalCity,
            arrivalAirport: stopoverToUpdate.arrivalAirport,
            arrivalAirportIATA: stopoverToUpdate.arrivalAirportIATA || null,
            arrivalTerminal: stopoverToUpdate.arrivalTerminal || null,
            arrivalDate: stopoverArrivalFormatted,
            arrivalTime: stopoverToUpdate.arrivalTime,
            arrivalInformation: stopoverToUpdate.arrivalInformation || null,
            hasBaggageTransfer: stopoverToUpdate.hasBaggageTransfer || true,
          },
        });
      }

      if (stopoversToCreate.length > 0) {
        await prisma.flightStopover.createMany({
          data: stopoversToCreate.map((stopover) => {
            const stopoverDepartureFormatted = new Date(
              `${stopover.departureDate}T${stopover.departureTime}`
            );
            const stopoverArrivalFormatted = new Date(
              `${stopover.arrivalDate}T${stopover.arrivalTime}`
            );

            return {
              departureCountry: stopover.departureCountry,
              departureCity: stopover.departureCity,
              departureAirport: stopover.departureAirport,
              departureAirportIATA: stopover.departureAirportIATA || null,
              departureTerminal: stopover.departureTerminal || null,
              departureDate: stopoverDepartureFormatted,
              departureTime: stopover.departureTime,
              departureInformation: stopover.departureInformation || null,
              arrivalCountry: stopover.arrivalCountry,
              arrivalCity: stopover.arrivalCity,
              arrivalAirport: stopover.arrivalAirport,
              arrivalAirportIATA: stopover.arrivalAirportIATA || null,
              arrivalTerminal: stopover.arrivalTerminal || null,
              arrivalDate: stopoverArrivalFormatted,
              arrivalTime: stopover.arrivalTime,
              arrivalInformation: stopover.arrivalInformation || null,
              hasBaggageTransfer: stopover.hasBaggageTransfer || true,
              flightId: id,
            };
          }),
        });
      }

      if (documentsToDelete.length > 0) {
        const documentsToRemove = await prisma.document.findMany({
          where: {
            id: { in: documentsToDelete },
            entityType: "flight",
          },
          select: {
            id: true,
            fileUrl: true,
          },
        });

        await Promise.all(
          documentsToRemove.map(async (doc) => {
            await deleteDocument({
              documentId: doc.id,
              prisma: db,
            });
          })
        );
      }

      if (documents.length > 0) {
        await Promise.all(
          documents.map(async (doc) => {
            if (
              doc.url &&
              doc.url.startsWith("blob:") &&
              doc.file instanceof File
            ) {
              await uploadDocument({
                file: doc.file,
                entityId: id,
                entityType: "flight",
                createdBy: user.id,
              });
            }
          })
        );
      }

      return updatedFlight;
    });

    revalidatePath("/dashboard/flight");
    revalidatePath(`/dashboard/flight/${id}`);

    const updatedFlight = await getFlightById(id);

    if (!updatedFlight) {
      return {
        success: false,
        error: "Impossible de récupérer le vol après mise à jour",
      };
    }

    return {
      success: true,
      flight: updatedFlight,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la mise à jour du vol",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la mise à jour du vol",
    };
  }
}
