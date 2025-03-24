"use server";

import { db } from "@/lib/database/db";
import { FlightFormData } from "@/types/flight";
import { getCurrentUser } from "@/lib/lucia";
import { revalidatePath } from "next/cache";
import { logger } from "@/utils/logger";
import { Flight, Document, FlightClass, FlightOption } from "@prisma/client";
import {
  deleteDocument,
  uploadDocument,
} from "@/lib/storageUtilities/documents";

interface CreateFlightResponse {
  success: boolean;
  error?: string;
  flightId?: string;
}

interface FlightResponse {
  success: boolean;
  error?: string;
  flight?: Flight & {
    documents: Document[];
    flightClasses: FlightClass[];
    flightOptions: FlightOption[];
  };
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
      ...rest
    } = data;

    const departureDateFormatted = new Date(
      `${departureDate}T${departureTime}`
    );
    const arrivalDateFormatted = new Date(`${arrivalDate}T${arrivalTime}`);

    // Créer le vol dans une transaction pour garantir l'atomicité des opérations
    const flight = await db.$transaction(async (prisma) => {
      // 1. Créer le vol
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
        },
      });

      return newFlight;
    });

    if (documents.length > 0) {
      await Promise.all(
        documents.map(async (doc) => {
          // Vérifier si c'est un nouveau document (avec une URL blob)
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

export async function getFlightById(id: string): Promise<
  | (Flight & {
      documents: Document[];
      flightClasses: FlightClass[];
      flightOptions: FlightOption[];
    })
  | null
> {
  try {
    const flight = await db.flight.findUnique({
      where: { id },
      include: {
        flightClasses: true,
        flightOptions: true,
        documents: true,
      },
    });

    return flight;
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
      ...rest
    } = data;

    const departureDateTime = new Date(`${departureDate}T${departureTime}`);
    const arrivalDateTime = new Date(`${arrivalDate}T${arrivalTime}`);

    // Récupérer les IDs existants
    const existingClassIds = new Set(
      existingFlight.flightClasses.map((fc) => fc.id)
    );
    const existingOptionIds = new Set(
      existingFlight.flightOptions.map((fo) => fo.id)
    );

    // Traiter les flightClasses
    const classesToCreate = flightClasses.filter((fc) => !fc.dbId);
    const classesToUpdate = flightClasses.filter(
      (fc) => fc.dbId && existingClassIds.has(fc.dbId)
    );
    const classIdsToKeep = new Set(classesToUpdate.map((fc) => fc.dbId));
    const classIdsToDelete = [...existingClassIds].filter(
      (id) => !classIdsToKeep.has(id)
    );

    // Traiter les flightOptions
    const optionsToCreate = flightOptions.filter((fo) => !fo.dbId);
    const optionsToUpdate = flightOptions.filter(
      (fo) => fo.dbId && existingOptionIds.has(fo.dbId)
    );
    const optionIdsToKeep = new Set(optionsToUpdate.map((fo) => fo.dbId));
    const optionIdsToDelete = [...existingOptionIds].filter(
      (id) => !optionIdsToKeep.has(id)
    );

    // Transaction pour garantir l'atomicité des opérations
    const flight = await db.$transaction(async (prisma) => {
      // 1. Mettre à jour le vol principal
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

      // 2. Supprimer les classes qui n'existent plus
      if (classIdsToDelete.length > 0) {
        await prisma.flightClass.deleteMany({
          where: {
            id: { in: classIdsToDelete },
            flightId: id,
          },
        });
      }

      // 3. Mettre à jour les classes existantes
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

      // 4. Créer les nouvelles classes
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

      // 5. Supprimer les options qui n'existent plus
      if (optionIdsToDelete.length > 0) {
        await prisma.flightOption.deleteMany({
          where: {
            id: { in: optionIdsToDelete },
            flightId: id,
          },
        });
      }

      // 6. Mettre à jour les options existantes
      for (const optionToUpdate of optionsToUpdate) {
        await prisma.flightOption.update({
          where: { id: optionToUpdate.dbId },
          data: {
            type: optionToUpdate.type,
            details: optionToUpdate.details || null,
          },
        });
      }

      // 7. Créer les nouvelles options
      if (optionsToCreate.length > 0) {
        await prisma.flightOption.createMany({
          data: optionsToCreate.map((fo) => ({
            type: fo.type,
            details: fo.details || null,
            flightId: id,
          })),
        });
      }

      // 8. Gérer les documents

      // Supprimer les documents existants à supprimer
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

        // Supprimer les fichiers de Firebase Storage et les entrées en BDD
        await Promise.all(
          documentsToRemove.map(async (doc) => {
            await deleteDocument({
              documentId: doc.id,
              prisma: db,
            });
          })
        );
      }

      // Ajouter les nouveaux documents
      if (documents.length > 0) {
        await Promise.all(
          documents.map(async (doc) => {
            // N'uploader que les nouveaux documents (avec une URL blob)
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

    const flightById = await getFlightById(id);

    return {
      success: true,
      flight: {
        ...flightById,
        departureDate: new Date(flightById.departureDate),
        arrivalDate: new Date(flightById.arrivalDate),
      },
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
