"use server";

import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { AutocarAgencyFormData } from "@/types/autocar";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";
import {
  AutocarAgency,
  AutocarAgencySeat,
  AutocarClient,
} from "@prisma/client";

interface AutocarAgencyResponse {
  success: boolean;
  error?: string;
  agency?: AutocarAgency & {
    autocarAgencySeats: AutocarAgencySeat[];
    autocarClients: AutocarClient[];
  };
}

export async function getAutocarAgencies(autocarId: string) {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return [];
    }

    const agencies = await db.autocarAgency.findMany({
      where: {
        autocarId,
        autocar: {
          organizationId: user.organizationId,
        },
      },
      include: {
        autocarAgencySeats: true,
        autocarClients: true,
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
  autocarId: string,
  seatClass: string
) {
  try {
    const assignedSeats = await db.autocarAgencySeat.aggregate({
      where: {
        autocarAgency: {
          autocarId,
        },
        seatClass,
      },
      _sum: {
        quantity: true,
      },
    });

    return assignedSeats._sum.quantity || 0;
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
export async function saveAutocarAgency(
  autocarId: string,
  data: AutocarAgencyFormData
): Promise<AutocarAgencyResponse> {
  try {
    const user = await getCurrentUser();

    if (!user?.organizationId) {
      return {
        success: false,
        error: "Vous devez être connecté et associé à une organisation",
      };
    }

    const autocar = await db.autocar.findUnique({
      where: {
        id: autocarId,
        organizationId: user.organizationId,
      },
      include: {
        autocarClasses: true,
      },
    });

    if (!autocar) {
      return {
        success: false,
        error:
          "Vol introuvable ou vous n'avez pas les autorisations nécessaires",
      };
    }

    // Vérification que le nom de l'agence n'est pas déjà pris
    const existingAgency = await db.autocarAgency.findFirst({
      where: {
        autocarId,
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
    const totalAllocatedSeatsQuery = await db.autocarAgency.aggregate({
      where: {
        autocarId,
        ...(data.id ? { id: { not: data.id } } : {}),
      },
      _sum: {
        totalSeats: true,
      },
    });

    const totalAllocatedSeats = totalAllocatedSeatsQuery._sum.totalSeats || 0;

    // Vérifier que le nombre total de sièges ne dépasse pas la capacité du vol
    if (totalAllocatedSeats + data.totalSeats > autocar.totalSeats) {
      return {
        success: false,

        error: `Le nombre total de sièges attribués (${
          totalAllocatedSeats + data.totalSeats
        }) dépasse la capacité totale de l'autocar (${autocar.totalSeats})`,
      };
    }

    // Détermine si l'agence utilise le mode avec types de sièges ou le mode global
    const usesSeatTypesMode =
      data.autocarAgencySeats && data.autocarAgencySeats.length > 0;

    // Si nous avons des sièges et que l'agence utilise le mode avec types
    if (usesSeatTypesMode) {
      // Vérification que le total des sièges par type correspond au total global
      const totalSeatsInTypes = data.autocarAgencySeats.reduce(
        (total, seat) => total + (seat.quantity || 0),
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
        const existingAgency = await db.autocarAgency.findUnique({
          where: { id: data.id },
          include: { autocarAgencySeats: true },
        });

        if (!existingAgency) {
          return {
            success: false,
            error: "Agence introuvable",
          };
        }

        // Pour chaque type de siège, vérifier en tenant compte des allocations actuelles
        for (const seat of data.autocarAgencySeats) {
          // Trouver le siège correspondant dans l'agence existante
          const existingSeat = existingAgency.autocarAgencySeats.find(
            (s: AutocarAgencySeat) => s.seatPurchaseId === seat.seatPurchaseId
          );

          const currentSeatQuantity = existingSeat?.quantity || 0;

          // Calculer combien de sièges sont déjà attribués à d'autres agences
          const otherAgenciesSeats = await db.autocarAgencySeat.aggregate({
            where: {
              autocarAgency: {
                autocarId,
                id: { not: data.id },
              },
              seatPurchaseId: seat.seatPurchaseId,
            },
            _sum: {
              quantity: true,
            },
          });

          const otherAssignedSeats = otherAgenciesSeats._sum.quantity || 0;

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
            if (seat.quantity > actuallyAvailable + currentSeatQuantity) {
              return {
                success: false,
                error: `Pas assez de sièges disponibles pour le type ${
                  seat.seatClass
                }/${seat.clientType}/${seat.category}. Disponible: ${
                  actuallyAvailable + currentSeatQuantity
                }, Demandé: ${seat.quantity}`,
              };
            }
          }
        }
      }
    }

    // Transaction pour créer ou mettre à jour l'agence et ses sièges
    const agency = await db.$transaction(async (prisma) => {
      let agency: AutocarAgency;
      let existingSeats: AutocarAgencySeat[] = [];

      if (data.id) {
        // Récupérer les sièges existants pour cette agence
        existingSeats = await prisma.autocarAgencySeat.findMany({
          where: {
            autocarAgencyId: data.id,
          },
        });

        const updateData: Partial<AutocarAgency> = {
          agencyName: data.agencyName,
          responsibleName: data.responsibleName,
          responsibleRole: data.responsibleRole,
          totalSeats: data.totalSeats,
          hasAccess: data.hasAccess,
        };

        agency = await prisma.autocarAgency.update({
          where: {
            id: data.id,
            autocarId,
          },
          data: updateData,
        });
      } else {
        agency = await prisma.autocarAgency.create({
          data: {
            autocarId,
            agencyName: data.agencyName,
            responsibleName: data.responsibleName,
            responsibleRole: data.responsibleRole,
            totalSeats: data.totalSeats,
            hasAccess: data.hasAccess,
          },
        });
      }

      // Créer les sièges par type seulement s'il y en a
      if (data.autocarAgencySeats && data.autocarAgencySeats.length > 0) {
        // Identifier les IDs de sièges qui viennent du frontend
        const frontendSeatIds = data.autocarAgencySeats
          .filter((seat) => seat.id)
          .map((seat) => seat.id as string);

        // Supprimer les sièges qui existent en base mais qui ne sont plus dans les données frontend
        if (existingSeats.length > 0) {
          const seatsToDelete = existingSeats.filter(
            (seat) => !frontendSeatIds.includes(seat.id)
          );

          if (seatsToDelete.length > 0) {
            await prisma.autocarAgencySeat.deleteMany({
              where: {
                id: {
                  in: seatsToDelete.map((seat) => seat.id),
                },
              },
            });
          }
        }

        // Traiter chaque siège individuellement pour créer ou mettre à jour
        for (const seat of data.autocarAgencySeats) {
          if (seat.id && existingSeats.some((es) => es.id === seat.id)) {
            // Mise à jour d'un siège existant
            await prisma.autocarAgencySeat.update({
              where: { id: seat.id },
              data: {
                clientType: seat.clientType || "adult",
                seatClass: seat.seatClass,
                category: seat.category || "standard",
                basePrice: seat.basePrice,
                airportTax: seat.airportTax,
                sellingPrice: seat.sellingPrice,
                quantity: seat.quantity,
                seatPurchaseId: seat.seatPurchaseId,
              },
            });
          } else {
            // Création d'un nouveau siège
            await prisma.autocarAgencySeat.create({
              data: {
                autocarAgencyId: agency.id,
                clientType: seat.clientType || "adult",
                seatClass: seat.seatClass,
                category: seat.category || "standard",
                basePrice: seat.basePrice,
                airportTax: seat.airportTax,
                sellingPrice: seat.sellingPrice,
                quantity: seat.quantity,
                seatPurchaseId: seat.seatPurchaseId,
              },
            });
          }
        }
      } else if (existingSeats.length > 0) {
        // Si plus aucun siège n'est spécifié mais qu'il en existait, tous les supprimer
        await prisma.autocarAgencySeat.deleteMany({
          where: {
            autocarAgencyId: agency.id,
          },
        });
      }

      return agency;
    });

    const completeAgency = await db.autocarAgency.findUnique({
      where: { id: agency.id },
      include: {
        autocarAgencySeats: true,
        autocarClients: true,
        autocar: {
          include: {
            seatPurchases: true,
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

    revalidatePath(`/dashboard/autocar/${autocarId}`);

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
export async function deleteAutocarAgency(
  autocarId: string,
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

    const agency = await db.autocarAgency.findFirst({
      where: {
        id: agencyId,
        autocarId,
        autocar: {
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

    await db.autocarAgency.delete({
      where: {
        id: agencyId,
      },
    });

    revalidatePath(`/dashboard/autocar/${autocarId}`);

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
  autocarId: string,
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

    const agency = await db.autocarAgency.findFirst({
      where: {
        id: agencyId,
        autocarId,
        autocar: {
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

    await db.autocarAgency.update({
      where: {
        id: agencyId,
      },
      data: {
        hasAccess,
      },
    });

    revalidatePath(`/dashboard/autocar/${autocarId}`);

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
