"use server";

import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { FlightAgencyFormData } from "@/types/flight";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";
import { FlightAgency, FlightAgencySeat, FlightClient } from "@prisma/client";

interface FlightAgencyResponse {
  success: boolean;
  error?: string;
  agency?: FlightAgency & {
    flightAgencySeats: FlightAgencySeat[];
    flightClients: FlightClient[];
  };
}

/**
 * Récupère les agences associées à un vol
 */
export async function getFlightAgencies(flightId: string) {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return [];
    }

    const agencies = await db.flightAgency.findMany({
      where: {
        flightId,
        flight: {
          organizationId: user.organizationId,
        },
      },
      include: {
        flightAgencySeats: {
          include: {
            flightClass: true,
          },
        },
        flightClients: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return agencies;
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des agences",
      context: error,
    }).error();
    return [];
  }
}

/**
 * Calcule le nombre total de sièges déjà attribués pour une classe de vol
 */
export async function getAssignedSeatsCount(
  flightId: string,
  flightClassId: string
) {
  try {
    const assignedSeats = await db.flightAgencySeat.aggregate({
      where: {
        flightAgency: {
          flightId,
        },
        flightClassId,
      },
      _sum: {
        seatCount: true,
      },
    });

    return assignedSeats._sum.seatCount || 0;
  } catch (error) {
    logger({
      message: "Erreur lors du calcul des sièges attribués",
      context: error,
    }).error();
    return 0;
  }
}

/**
 * Ajoute ou met à jour une agence pour un vol
 */
export async function saveFlightAgency(
  flightId: string,
  data: FlightAgencyFormData
): Promise<FlightAgencyResponse> {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return {
        success: false,
        error: "Vous devez être connecté et associé à une organisation",
      };
    }

    const flight = await db.flight.findUnique({
      where: {
        id: flightId,
        organizationId: user.organizationId,
      },
      include: {
        flightClasses: true,
      },
    });

    if (!flight) {
      return {
        success: false,
        error:
          "Vol introuvable ou vous n'avez pas les autorisations nécessaires",
      };
    }

    // Vérification que le nom de l'agence n'est pas déjà pris
    const existingAgency = await db.flightAgency.findFirst({
      where: {
        flightId,
        agencyName: data.agencyName,
        ...(data.id ? { id: { not: data.id } } : {}),
      },
    });

    if (existingAgency) {
      return {
        success: false,
        error:
          "Le nom de l'agence est déjà utilisé pour ce vol. Veuillez choisir un autre nom.",
      };
    }

    // Calcul des sièges déjà attribués globalement pour vérifier la limite globale
    const totalAllocatedSeatsQuery = await db.flightAgency.aggregate({
      where: {
        flightId,
        ...(data.id ? { id: { not: data.id } } : {}),
      },
      _sum: {
        totalSeats: true,
      },
    });

    const totalAllocatedSeats = totalAllocatedSeatsQuery._sum.totalSeats || 0;

    // Vérifier que le nombre total de sièges ne dépasse pas la capacité du vol
    if (totalAllocatedSeats + data.totalSeats > flight.totalSeats) {
      return {
        success: false,
        error: `Le nombre total de sièges attribués (${
          totalAllocatedSeats + data.totalSeats
        }) dépasse la capacité totale du vol (${flight.totalSeats})`,
      };
    }

    // Détermine si l'agence utilise le mode avec classes de sièges ou le mode global
    const usesClassMode =
      data.flightAgencySeats && data.flightAgencySeats.length > 0;

    // Si nous avons des classes de vol et que l'agence utilise le mode avec classes
    if (flight.flightClasses.length > 0 && usesClassMode) {
      // Vérification que le total des sièges par classe correspond au total global
      const totalSeatsInClasses = data.flightAgencySeats.reduce(
        (total, seat) => total + seat.seatCount,
        0
      );

      if (totalSeatsInClasses !== data.totalSeats) {
        return {
          success: false,
          error: `Le nombre total de sièges (${data.totalSeats}) ne correspond pas à la somme des sièges par classe (${totalSeatsInClasses})`,
        };
      }

      // Vérification des sièges pour chaque classe
      for (const seat of data.flightAgencySeats) {
        const flightClass = flight.flightClasses.find(
          (fc) => fc.id === seat.flightClassId
        );

        if (!flightClass) {
          return {
            success: false,
            error: `Classe de vol introuvable: ${seat.flightClassId}`,
          };
        }

        const currentAssignedSeats = data.id
          ? await db.flightAgencySeat.aggregate({
              where: {
                flightAgency: {
                  flightId,
                  id: { not: data.id },
                },
                flightClassId: seat.flightClassId,
              },
              _sum: {
                seatCount: true,
              },
            })
          : await db.flightAgencySeat.aggregate({
              where: {
                flightAgency: {
                  flightId,
                },
                flightClassId: seat.flightClassId,
              },
              _sum: {
                seatCount: true,
              },
            });

        const assignedSeats = currentAssignedSeats._sum.seatCount || 0;
        const availableSeats = flightClass.availableSeats || 0;

        if (assignedSeats + seat.seatCount > availableSeats) {
          return {
            success: false,
            error: `Pas assez de sièges disponibles pour la classe ${
              flightClass.name
            }. Disponible: ${availableSeats - assignedSeats}, Demandé: ${
              seat.seatCount
            }`,
          };
        }
      }
    }

    // Transaction pour créer ou mettre à jour l'agence et ses sièges
    const agency = await db.$transaction(async (prisma) => {
      let agency: FlightAgency;

      if (data.id) {
        const updateData: Partial<FlightAgency> = {
          agencyName: data.agencyName,
          responsibleName: data.responsibleName,
          responsibleRole: data.responsibleRole,
          totalSeats: data.totalSeats,
          hasAccess: data.hasAccess,
          notes: data.notes,
        };

        agency = await prisma.flightAgency.update({
          where: {
            id: data.id,
            flightId,
          },
          data: updateData,
        });

        // Suppression des anciens sièges avant de recréer
        await prisma.flightAgencySeat.deleteMany({
          where: {
            flightAgencyId: agency.id,
          },
        });
      } else {
        agency = await prisma.flightAgency.create({
          data: {
            flightId,
            agencyName: data.agencyName,
            responsibleName: data.responsibleName,
            responsibleRole: data.responsibleRole,
            totalSeats: data.totalSeats,
            hasAccess: data.hasAccess,
            notes: data.notes,
          },
        });
      }

      // Créer les sièges par classe seulement s'il y en a
      if (data.flightAgencySeats.length > 0) {
        await prisma.flightAgencySeat.createMany({
          data: data.flightAgencySeats.map((seat) => ({
            flightAgencyId: agency.id,
            flightClassId: seat.flightClassId,
            seatCount: seat.seatCount,
            basePrice: seat.basePrice,
            airportTax: seat.airportTax,
          })),
        });
      }

      return agency;
    });

    const completeAgency = await db.flightAgency.findUnique({
      where: { id: agency.id },
      include: {
        flightAgencySeats: {
          include: {
            flightClass: true,
          },
        },
        flightClients: true,
      },
    });

    revalidatePath(`/dashboard/flight/${flightId}`);

    return {
      success: true,
      agency: completeAgency,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de l'enregistrement de l'agence",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de l'enregistrement de l'agence",
    };
  }
}

/**
 * Supprime une agence de vol
 */
export async function deleteFlightAgency(
  flightId: string,
  agencyId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return {
        success: false,
        error: "Vous devez être connecté et associé à une organisation",
      };
    }

    const agency = await db.flightAgency.findFirst({
      where: {
        id: agencyId,
        flightId,
        flight: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!agency) {
      return {
        success: false,
        error:
          "Agence introuvable ou vous n'avez pas les autorisations nécessaires",
      };
    }

    await db.flightAgency.delete({
      where: {
        id: agencyId,
      },
    });

    revalidatePath(`/dashboard/flight/${flightId}`);

    return {
      success: true,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression de l'agence",
      context: error,
    }).error();
    return {
      success: false,
      error: "Une erreur est survenue lors de la suppression de l'agence",
    };
  }
}

/**
 * Donne ou retire l'accès à une agence
 */
export async function toggleAgencyAccess(
  flightId: string,
  agencyId: string,
  hasAccess: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return {
        success: false,
        error: "Vous devez être connecté et associé à une organisation",
      };
    }

    const agency = await db.flightAgency.findFirst({
      where: {
        id: agencyId,
        flightId,
        flight: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!agency) {
      return {
        success: false,
        error:
          "Agence introuvable ou vous n'avez pas les autorisations nécessaires",
      };
    }

    await db.flightAgency.update({
      where: {
        id: agencyId,
      },
      data: {
        hasAccess,
      },
    });

    revalidatePath(`/dashboard/flight/${flightId}`);

    return {
      success: true,
    };
  } catch (error) {
    logger({
      message: "Erreur lors de la modification de l'accès à l'agence",
      context: error,
    }).error();
    return {
      success: false,
      error:
        "Une erreur est survenue lors de la modification de l'accès à l'agence",
    };
  }
}
