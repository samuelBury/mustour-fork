import { db } from "@/lib/database/db";
import type { QuoteWithProducts } from "@/types/quote";

/**
 * Récupère tous les devis d'une réservation
 * @param reservationId - ID de la réservation
 * @param organizationId - ID de l'organisation (multi-tenancy)
 * @returns Liste des devis triés par numéro
 */
export const getQuotesByReservationId = async (
  reservationId: string,
  organizationId: string
) => {
  // Vérifier que la réservation appartient à l'organisation
  const reservation = await db.reservation.findFirst({
    where: {
      id: reservationId,
      organizationId,
    },
  });

  if (!reservation) {
    throw new Error("Reservation not found or access denied");
  }

  return db.quote.findMany({
    where: {
      reservationId,
    },
    orderBy: {
      quoteNumber: "asc",
    },
    include: {
      reservation: {
        select: {
          id: true,
          organizationId: true,
        },
      },
    },
  });
};

/**
 * Récupère un devis avec tous ses produits
 * @param quoteId - ID du devis
 * @param organizationId - ID de l'organisation (multi-tenancy)
 * @returns Devis complet avec tous les produits
 */
export const getQuoteById = async (
  quoteId: string,
  organizationId: string
): Promise<QuoteWithProducts | null> => {
  const quote = await db.quote.findFirst({
    where: {
      id: quoteId,
      reservation: {
        organizationId,
      },
    },
    include: {
      reservation: true,
      quotedFlights: {
        orderBy: { order: "asc" },
      },
      quotedTransfers: {
        orderBy: { order: "asc" },
      },
      quotedAccommodations: {
        include: {
          quotedRooms: true,
        },
        orderBy: { order: "asc" },
      },
    },
  });

  return quote as QuoteWithProducts | null;
};

/**
 * Alias de getQuoteById pour plus de clarté
 */
export const getQuoteWithProducts = getQuoteById;

/**
 * Récupère le devis accepté d'une réservation
 * @param reservationId - ID de la réservation
 * @param organizationId - ID de l'organisation (multi-tenancy)
 * @returns Le devis accepté ou null
 */
export const getAcceptedQuote = async (
  reservationId: string,
  organizationId: string
): Promise<QuoteWithProducts | null> => {
  // Vérifier que la réservation appartient à l'organisation
  const reservation = await db.reservation.findFirst({
    where: {
      id: reservationId,
      organizationId,
    },
  });

  if (!reservation) {
    throw new Error("Reservation not found or access denied");
  }

  const quote = await db.quote.findFirst({
    where: {
      reservationId,
      status: "ACCEPTED",
    },
    include: {
      reservation: true,
      quotedFlights: {
        orderBy: { order: "asc" },
      },
      quotedTransfers: {
        orderBy: { order: "asc" },
      },
      quotedAccommodations: {
        include: {
          quotedRooms: true,
        },
        orderBy: { order: "asc" },
      },
    },
  });

  return quote as QuoteWithProducts | null;
};

/**
 * Calcule le prochain numéro de devis pour une réservation
 * @param reservationId - ID de la réservation
 * @returns Le prochain numéro de devis (max + 1)
 */
export const getNextQuoteNumber = async (
  reservationId: string
): Promise<number> => {
  const maxQuote = await db.quote.findFirst({
    where: {
      reservationId,
    },
    orderBy: {
      quoteNumber: "desc",
    },
    select: {
      quoteNumber: true,
    },
  });

  return (maxQuote?.quoteNumber || 0) + 1;
};
