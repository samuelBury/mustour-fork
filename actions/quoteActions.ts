"use server";

import { withAuth } from "@/lib/actions/withAuth";
import { quoteService } from "@/services/quote/quote.service";
import { productSelectionService } from "@/services/quote/product-selection.service";
import type {
  UpdateQuoteInput,
  AddFlightInput,
  AddTransferInput,
  AddAccommodationInput,
  AddRoomInput,
} from "@/types/quote";
import type {
  ReservationSelections,
  PassengerInfo,
} from "@/types/reservation/passengerSelection";
import type { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";

// ============================================
// GESTION DES DEVIS
// ============================================

/**
 * Crée un nouveau devis pour une réservation
 * Accepte passengerSelections pour créer automatiquement les QuotedFlight/Transfer
 * Accepte wizardHotelSelections pour créer automatiquement les QuotedAccommodation/QuotedRoom
 */
export const createQuoteAction = withAuth(
  async (
    organizationId: string,
    input: {
      reservationId: string;
      flightSearchData?: Record<string, unknown>;
      hotelSearchData?: Record<string, unknown>;
      transferSearchData?: Record<string, unknown>;
      passengerSelections?: ReservationSelections;
      passengers?: PassengerInfo[];
      wizardHotelSelections?: WizardHotelSelection[];
      notes?: string;
      validUntil?: Date;
    }
  ) => {
    return quoteService.createNewQuote({
      ...input,
      organizationId,
    });
  },
  "Erreur lors de la création du devis"
);

/**
 * Récupère tous les devis d'une réservation
 */
export const getReservationQuotesAction = withAuth(
  async (organizationId: string, reservationId: string) => {
    return quoteService.getReservationQuotes(reservationId, organizationId);
  },
  "Erreur lors de la récupération des devis"
);

/**
 * Récupère un devis avec tous ses produits
 */
export const getQuoteDetailsAction = withAuth(
  async (organizationId: string, quoteId: string) => {
    const quote = await quoteService.getQuoteDetails(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable");
    }

    return quote;
  },
  "Erreur lors de la récupération du devis"
);

/**
 * Duplique un devis existant
 */
export const duplicateQuoteAction = withAuth(
  async (organizationId: string, sourceQuoteId: string) => {
    return quoteService.duplicateExistingQuote(sourceQuoteId, organizationId);
  },
  "Erreur lors de la duplication du devis"
);

/**
 * Met à jour un devis (données générales : notes, validUntil, searchData, etc.)
 * Pour changer le statut, utiliser acceptQuoteAction(), rejectQuoteAction() ou sendQuoteToClientAction()
 */
export const updateQuoteDataAction = withAuth(
  async (organizationId: string, quoteId: string, data: UpdateQuoteInput) => {
    return quoteService.updateQuoteData(quoteId, data, organizationId);
  },
  "Erreur lors de la mise à jour du devis"
);

/**
 * Accepte un devis
 */
export const acceptQuoteAction = withAuth(
  async (organizationId: string, quoteId: string) => {
    return quoteService.acceptQuote(quoteId, organizationId);
  },
  "Erreur lors de l'acceptation du devis"
);

/**
 * Rejette un devis
 */
export const rejectQuoteAction = withAuth(
  async (organizationId: string, quoteId: string) => {
    return quoteService.rejectQuote(quoteId, organizationId);
  },
  "Erreur lors du rejet du devis"
);

/**
 * Supprime un devis
 */
export const deleteQuoteAction = withAuth(
  async (organizationId: string, quoteId: string) => {
    await quoteService.deleteQuote(quoteId, organizationId);
    return null;
  },
  "Erreur lors de la suppression du devis"
);

// ============================================
// GESTION DES PRODUITS DANS UN DEVIS
// ============================================

/**
 * Ajoute un vol à un devis
 */
export const addFlightToQuoteAction = withAuth(
  async (organizationId: string, quoteId: string, data: AddFlightInput) => {
    return productSelectionService.addFlight(quoteId, data, organizationId);
  },
  "Erreur lors de l'ajout du vol au devis"
);

/**
 * Supprime un vol d'un devis
 */
export const removeFlightFromQuoteAction = withAuth(
  async (organizationId: string, quotedFlightId: string, quoteId: string) => {
    await productSelectionService.removeFlight(
      quotedFlightId,
      quoteId,
      organizationId
    );
    return null;
  },
  "Erreur lors de la suppression du vol"
);

/**
 * Met à jour les notes d'un vol
 */
export const updateFlightNotesAction = withAuth(
  async (organizationId: string, quotedFlightId: string, notes: string) => {
    return productSelectionService.updateFlightNotes(
      quotedFlightId,
      notes,
      organizationId
    );
  },
  "Erreur lors de la mise à jour des notes du vol"
);

/**
 * Ajoute un transfert à un devis
 */
export const addTransferToQuoteAction = withAuth(
  async (organizationId: string, quoteId: string, data: AddTransferInput) => {
    return productSelectionService.addTransfer(quoteId, data, organizationId);
  },
  "Erreur lors de l'ajout du transfert au devis"
);

/**
 * Supprime un transfert d'un devis
 */
export const removeTransferFromQuoteAction = withAuth(
  async (organizationId: string, quotedTransferId: string, quoteId: string) => {
    await productSelectionService.removeTransfer(
      quotedTransferId,
      quoteId,
      organizationId
    );
    return null;
  },
  "Erreur lors de la suppression du transfert"
);

/**
 * Met à jour les notes d'un transfert
 */
export const updateTransferNotesAction = withAuth(
  async (organizationId: string, quotedTransferId: string, notes: string) => {
    return productSelectionService.updateTransferNotes(
      quotedTransferId,
      notes,
      organizationId
    );
  },
  "Erreur lors de la mise à jour des notes du transfert"
);

/**
 * Ajoute un hébergement avec ses chambres à un devis
 */
export const addAccommodationToQuoteAction = withAuth(
  async (
    organizationId: string,
    quoteId: string,
    accommodationData: AddAccommodationInput,
    rooms: AddRoomInput[]
  ) => {
    return productSelectionService.addAccommodation(
      quoteId,
      accommodationData,
      rooms,
      organizationId
    );
  },
  "Erreur lors de l'ajout de l'hébergement au devis"
);

/**
 * Supprime un hébergement d'un devis
 */
export const removeAccommodationFromQuoteAction = withAuth(
  async (
    organizationId: string,
    quotedAccommodationId: string,
    quoteId: string
  ) => {
    await productSelectionService.removeAccommodation(
      quotedAccommodationId,
      quoteId,
      organizationId
    );
    return null;
  },
  "Erreur lors de la suppression de l'hébergement"
);
