import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { tripLinkingService } from "../trip/tripLinking.service";
import { revalidatePath } from "next/cache";

/**
 * Crée les associations globales pour un AgeType
 */
export async function handleGlobalAssociations(
  ageTypeId: string,
  isGlobalForHostings: boolean,
  isGlobalForFlights: boolean
) {
  const user = await getCurrentUser();
  const { organizationId } = user;

  try {
    const promises: Promise<unknown>[] = [];

    // Créer les associations pour tous les hébergements existants
    if (isGlobalForHostings) {
      const hostings = await db.hosting.findMany({
        where: { organizationId },
        select: { id: true },
      });

      const hostingPromises = hostings.map((hosting) =>
        afterHostingCreated(hosting.id, organizationId)
      );
      promises.push(...hostingPromises);
    }

    // Créer les associations pour tous les vols existants
    if (isGlobalForFlights) {
      const flights = await db.flight.findMany({
        where: { organizationId },
        select: { id: true },
      });

      const flightPromises = flights.map((flight) =>
        afterFlightCreated(flight.id, organizationId)
      );
      promises.push(...flightPromises);
    }

    await Promise.all(promises);
  } catch (error) {
    logger({
      message: "Erreur lors de la création des associations globales",
      context: { error, ageTypeId, isGlobalForHostings, isGlobalForFlights },
    }).error();
    throw error;
  }
}

/**
 * Hook appelé après la création d'un hébergement
 * Crée automatiquement les associations avec les AgeTypes globaux
 */
export async function afterHostingCreated(
  hostingId: string,
  organizationId: string,
  tripId?: string
) {
  try {
    // Récupérer tous les AgeTypes globaux pour les hébergements
    const globalAgeTypes = await db.ageType.findMany({
      where: {
        organizationId,
        isGlobalForHostings: true,
        isActive: true,
      },
      select: { id: true },
    });

    // Créer les associations
    if (globalAgeTypes.length > 0) {
      await db.hostingAgeType.createMany({
        data: globalAgeTypes.map((ageType, index) => ({
          hostingId,
          ageTypeId: ageType.id,
          order: index,
        })),
        skipDuplicates: true, // Ignorer si l'association existe déjà
      });
    }
  } catch (error) {
    logger({
      message: "Erreur dans afterHostingCreated",
      context: { error, hostingId, organizationId },
    }).error();
    // Ne pas propager l'erreur pour ne pas bloquer la création de l'hébergement
  }

  try {
    // Si un tripId est fourni, lier automatiquement l'hébergement au trip
    if (tripId) {
      const linkResult = await tripLinkingService.linkHostingToTrip({
        hostingId: hostingId,
        tripId,
      });

      if (!linkResult.success) {
        logger({
          message: "Failed to link hosting to trip",
          context: {
            hostingId: hostingId,
            tripId,
            error: linkResult.error,
          },
        }).error();
      }

      revalidatePath(`/dashboard/trip/${tripId}`);
    }
  } catch (error) {}
}

/**
 * Hook appelé après la création d'un vol
 * Crée automatiquement les associations avec les AgeTypes globaux
 */
export async function afterFlightCreated(
  flightId: string,
  organizationId: string
) {
  try {
    // Récupérer tous les AgeTypes globaux pour les vols
    const globalAgeTypes = await db.ageType.findMany({
      where: {
        organizationId,
        isGlobalForFlights: true,
        isActive: true,
      },
      select: { id: true },
    });

    // Créer les associations
    if (globalAgeTypes.length > 0) {
      await db.flightAgeType.createMany({
        data: globalAgeTypes.map((ageType, index) => ({
          flightId,
          ageTypeId: ageType.id,
          order: index,
        })),
        skipDuplicates: true, // Ignorer si l'association existe déjà
      });
    }
  } catch (error) {
    logger({
      message: "Erreur dans afterFlightCreated",
      context: { error, flightId, organizationId },
    }).error();
    // Ne pas propager l'erreur pour ne pas bloquer la création du vol
  }
}
