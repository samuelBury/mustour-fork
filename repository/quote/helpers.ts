import { db } from "@/lib/database/db";
import { Prisma } from "@prisma/client";

/**
 * Structure d'include réutilisable pour récupérer un devis avec tous ses produits
 * Utilisé dans toutes les requêtes qui nécessitent QuoteWithProducts
 */
export const QUOTE_WITH_PRODUCTS_INCLUDE = {
  reservation: {
    include: {
      client: true,
      temporaryClient: true,
    },
  },
  quotedFlights: {
    orderBy: { order: "asc" as const },
  },
  quotedTransfers: {
    orderBy: { order: "asc" as const },
  },
  quotedAccommodations: {
    include: {
      quotedRooms: true,
    },
    orderBy: { order: "asc" as const },
  },
} satisfies Prisma.QuoteInclude;

/**
 * Vérifie qu'un devis existe et appartient à l'organisation
 * Lance une erreur si le devis n'est pas trouvé ou si l'accès est refusé
 *
 * @param quoteId - ID du devis
 * @param organizationId - ID de l'organisation
 * @returns Le devis s'il existe et appartient à l'organisation
 * @throws Error si le devis n'existe pas ou si l'accès est refusé
 */
export const verifyQuoteAccess = async (
  quoteId: string,
  organizationId: string
) => {
  const quote = await db.quote.findFirst({
    where: {
      id: quoteId,
      reservation: {
        organizationId,
      },
    },
  });

  if (!quote) {
    throw new Error("Quote not found or access denied");
  }

  return quote;
};

/**
 * Vérifie qu'une réservation existe et appartient à l'organisation
 * Lance une erreur si la réservation n'est pas trouvée ou si l'accès est refusé
 *
 * @param reservationId - ID de la réservation
 * @param organizationId - ID de l'organisation
 * @returns La réservation si elle existe et appartient à l'organisation
 * @throws Error si la réservation n'existe pas ou si l'accès est refusé
 */
export const verifyReservationAccess = async (
  reservationId: string,
  organizationId: string
) => {
  const reservation = await db.reservation.findFirst({
    where: {
      id: reservationId,
      organizationId,
    },
  });

  if (!reservation) {
    throw new Error("Reservation not found or access denied");
  }

  return reservation;
};

/**
 * Vérifie qu'un hébergement quoté existe et appartient à l'organisation
 * Lance une erreur si l'hébergement n'est pas trouvé ou si l'accès est refusé
 *
 * @param quotedAccommodationId - ID de l'hébergement quoté
 * @param organizationId - ID de l'organisation
 * @returns L'hébergement s'il existe et appartient à l'organisation
 * @throws Error si l'hébergement n'existe pas ou si l'accès est refusé
 */
export const verifyAccommodationAccess = async (
  quotedAccommodationId: string,
  organizationId: string
) => {
  const accommodation = await db.quotedAccommodation.findFirst({
    where: {
      id: quotedAccommodationId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
  });

  if (!accommodation) {
    throw new Error("Accommodation not found or access denied");
  }

  return accommodation;
};
