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
    transportAgencySeats: FlightAgencySeat[];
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
        transportAgencySeats: {
          include: {
            ageType: true,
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
  seatClass: string
) {
  try {
    const assignedSeats = await db.flightAgencySeat.aggregate({
      where: {
        flightAgency: {
          flightId,
        },
        seatClass,
      },
      _sum: {
        quantityBase: true,
      },
    });

    return assignedSeats._sum.quantityBase || 0;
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
        transportClasses: true,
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

    // Détermine si l'agence utilise le mode avec types de sièges ou le mode global
    const usesSeatTypesMode =
      data.transportAgencySeats && data.transportAgencySeats.length > 0;

    // Si nous avons des sièges et que l'agence utilise le mode avec types
    if (usesSeatTypesMode) {
      // Vérification que le total des sièges par type correspond au total global
      const totalSeatsInTypes = data.transportAgencySeats.reduce(
        (total, seat) => total + (seat.quantityBase || 0),
        0
      );

      if (totalSeatsInTypes !== data.totalSeats) {
        return {
          success: false,
          error: `Le nombre total de sièges (${data.totalSeats}) ne correspond pas à la somme des sièges par type (${totalSeatsInTypes})`,
        };
      }

      // Amélioration des vérifications pour la mise à jour
      if (data.id) {
        // Récupérer l'agence existante pour connaître ses allocations actuelles
        const existingAgency = await db.flightAgency.findUnique({
          where: { id: data.id },
          include: { transportAgencySeats: true },
        });

        if (!existingAgency) {
          return {
            success: false,
            error: "Agence introuvable",
          };
        }

        // Pour chaque type de siège, vérifier en tenant compte des allocations actuelles
        for (const seat of data.transportAgencySeats) {
          // Trouver le siège correspondant dans l'agence existante
          const existingSeat = existingAgency.transportAgencySeats.find(
            (s) => s.seatPurchaseId === seat.seatPurchaseId
          );

          const currentSeatQuantity = existingSeat?.quantityBase || 0;

          // Calculer combien de sièges sont déjà attribués à d'autres agences
          const otherAgenciesSeats = await db.flightAgencySeat.aggregate({
            where: {
              flightAgency: {
                flightId,
                id: { not: data.id },
              },
              seatPurchaseId: seat.seatPurchaseId,
            },
            _sum: {
              quantityBase: true,
            },
          });

          const otherAssignedSeats = otherAgenciesSeats._sum.quantityBase || 0;

          // Vérifier par rapport au total disponible pour cette classe
          // On recherche le seatPurchase correspondant
          const seatPurchase = await db.seatPurchase.findUnique({
            where: {
              id: seat.seatPurchaseId,
            },
          });

          if (seatPurchase) {
            const availableTotal = seatPurchase.quantity || 0;
            const actuallyAvailable = availableTotal - otherAssignedSeats;

            // Si on demande plus que ce qui est disponible en tenant compte de ce qu'on a déjà
            if (seat.quantityBase > actuallyAvailable + currentSeatQuantity) {
              return {
                success: false,
                error: `Pas assez de sièges disponibles pour le type ${
                  seat.seatClass
                }/${seat.isAllAges ? "all" : seat.ageTypeId}/${
                  seat.category
                }. Disponible: ${
                  actuallyAvailable + currentSeatQuantity
                }, Demandé: ${seat.quantityBase}`,
              };
            }
          }
        }
      }
    }

    // Transaction pour créer ou mettre à jour l'agence et ses sièges
    const agency = await db.$transaction(async (prisma) => {
      let agency: FlightAgency;
      let existingSeats: FlightAgencySeat[] = [];

      if (data.id) {
        // Récupérer les sièges existants pour cette agence
        existingSeats = await prisma.flightAgencySeat.findMany({
          where: {
            flightAgencyId: data.id,
          },
        });

        const updateData: Partial<FlightAgency> = {
          agencyName: data.agencyName,
          responsibleName: data.responsibleName,
          responsibleRole: data.responsibleRole,
          totalSeats: data.totalSeats,
          hasAccess: data.hasAccess,
        };

        agency = await prisma.flightAgency.update({
          where: {
            id: data.id,
            flightId,
          },
          data: updateData,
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
          },
        });
      }

      // Créer les sièges par type seulement s'il y en a
      if (data.transportAgencySeats && data.transportAgencySeats.length > 0) {
        // Identifier les IDs de sièges qui viennent du frontend
        const frontendSeatIds = data.transportAgencySeats
          .filter((seat) => seat.id)
          .map((seat) => seat.id as string);

        // Supprimer les sièges qui existent en base mais qui ne sont plus dans les données frontend
        if (existingSeats.length > 0) {
          const seatsToDelete = existingSeats.filter(
            (seat) => !frontendSeatIds.includes(seat.id)
          );

          if (seatsToDelete.length > 0) {
            await prisma.flightAgencySeat.deleteMany({
              where: {
                id: {
                  in: seatsToDelete.map((seat) => seat.id),
                },
              },
            });
          }
        }

        // Traiter chaque siège individuellement pour créer ou mettre à jour
        for (const seat of data.transportAgencySeats) {
          if (seat.id && existingSeats.some((es) => es.id === seat.id)) {
            // Mise à jour d'un siège existant
            await prisma.flightAgencySeat.update({
              where: { id: seat.id },
              data: {
                ageTypeId: seat.ageTypeId,
                isAllAges: seat.isAllAges || false,
                seatClass: seat.seatClass,
                category: seat.category || "standard",
                basePrice: seat.basePrice,
                tax: seat.tax,
                sellingPrice: seat.sellingPrice,
                quantityBase: seat.quantityBase,
                seatPurchaseId: seat.seatPurchaseId,
              },
            });
          } else {
            // Création d'un nouveau siège
            await prisma.flightAgencySeat.create({
              data: {
                flightAgencyId: agency.id,
                ageTypeId: seat.ageTypeId,
                isAllAges: seat.isAllAges || false,
                seatClass: seat.seatClass,
                category: seat.category || "standard",
                basePrice: seat.basePrice,
                tax: seat.tax,
                sellingPrice: seat.sellingPrice,
                quantityBase: seat.quantityBase,
                seatPurchaseId: seat.seatPurchaseId,
              },
            });
          }
        }
      } else if (existingSeats.length > 0) {
        // Si plus aucun siège n'est spécifié mais qu'il en existait, tous les supprimer
        await prisma.flightAgencySeat.deleteMany({
          where: {
            flightAgencyId: agency.id,
          },
        });
      }

      return agency;
    });

    const completeAgency = await db.flightAgency.findUnique({
      where: { id: agency.id },
      include: {
        transportAgencySeats: {
          include: {
            ageType: true,
          },
        },
        flightClients: true,
        flight: {
          include: {
            seatPurchases: {
              include: {
                ageType: true,
              },
            },
          },
        },
      },
    });

    if (!completeAgency) {
      return {
        success: false,
        error: "Une erreur est survenue lors de la récupération de l'agence",
      };
    }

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
