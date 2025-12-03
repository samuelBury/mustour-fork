import {
  addFlightToQuote,
  updateQuotedFlight,
  removeFlightFromQuote,
  updateFlightNotes,
  addTransferToQuote,
  updateQuotedTransfer,
  removeTransferFromQuote,
  updateTransferNotes,
  addAccommodationToQuote,
  updateQuotedAccommodation,
  removeAccommodationFromQuote,
  addRoomToAccommodation,
  updateQuotedRoom,
  calculateAndUpdateQuoteTotalPrice,
} from "@/repository/quote/mutations";
import { getQuoteById } from "@/repository/quote/queries";
import type {
  AddFlightInput,
  UpdateFlightInput,
  AddTransferInput,
  UpdateTransferInput,
  AddAccommodationInput,
  UpdateAccommodationInput,
  AddRoomInput,
  UpdateRoomInput,
  QuoteWithProducts,
} from "@/types/quote";
import type { QuotedFlight, QuotedTransfer, QuotedAccommodation, QuotedRoom } from "@prisma/client";

/**
 * Service de gestion des produits dans un devis
 * Orchestre l'ajout, modification et suppression de vols, transferts et hébergements
 */
export const productSelectionService = {
  // ============================================
  // FLIGHT MANAGEMENT
  // ============================================

  /**
   * Ajoute un vol à un devis
   * Valide que le devis est modifiable et recalcule le prix total
   */
  async addFlight(
    quoteId: string,
    data: AddFlightInput,
    organizationId: string
  ): Promise<QuotedFlight> {
    // Validation : vérifier que le devis est modifiable
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Ajouter le vol
    const flight = await addFlightToQuote(quoteId, data, organizationId);

    // Recalculer le prix total du devis
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return flight;
  },

  /**
   * Met à jour un vol dans un devis
   */
  async updateFlight(
    quotedFlightId: string,
    quoteId: string,
    data: UpdateFlightInput,
    organizationId: string
  ): Promise<QuotedFlight> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Mettre à jour le vol
    const flight = await updateQuotedFlight(
      quotedFlightId,
      data,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return flight;
  },

  /**
   * Supprime un vol d'un devis
   */
  async removeFlight(
    quotedFlightId: string,
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Supprimer le vol
    await removeFlightFromQuote(quotedFlightId, organizationId);

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);
  },

  /**
   * Met à jour les notes d'un vol
   */
  async updateFlightNotes(
    quotedFlightId: string,
    notes: string,
    organizationId: string
  ): Promise<QuotedFlight> {
    return updateFlightNotes(quotedFlightId, notes, organizationId);
  },

  // ============================================
  // TRANSFER MANAGEMENT
  // ============================================

  /**
   * Ajoute un transfert à un devis
   * Valide la cohérence si lié à un vol
   */
  async addTransfer(
    quoteId: string,
    data: AddTransferInput,
    organizationId: string
  ): Promise<QuotedTransfer> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Si lié à un vol, vérifier que le vol existe dans le devis
    if (data.linkedFlightId) {
      await this.validateFlightExistsInQuote(
        data.linkedFlightId,
        quoteId,
        organizationId
      );
    }

    // Ajouter le transfert
    const transfer = await addTransferToQuote(quoteId, data, organizationId);

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return transfer;
  },

  /**
   * Met à jour un transfert dans un devis
   */
  async updateTransfer(
    quotedTransferId: string,
    quoteId: string,
    data: UpdateTransferInput,
    organizationId: string
  ): Promise<QuotedTransfer> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Mettre à jour le transfert
    const transfer = await updateQuotedTransfer(
      quotedTransferId,
      data,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return transfer;
  },

  /**
   * Supprime un transfert d'un devis
   */
  async removeTransfer(
    quotedTransferId: string,
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Supprimer le transfert
    await removeTransferFromQuote(quotedTransferId, organizationId);

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);
  },

  /**
   * Met à jour les notes d'un transfert
   */
  async updateTransferNotes(
    quotedTransferId: string,
    notes: string,
    organizationId: string
  ): Promise<QuotedTransfer> {
    return updateTransferNotes(quotedTransferId, notes, organizationId);
  },

  // ============================================
  // ACCOMMODATION MANAGEMENT
  // ============================================

  /**
   * Ajoute un hébergement avec ses chambres à un devis
   * Valide les dates et crée l'hébergement avec les chambres en une transaction
   */
  async addAccommodation(
    quoteId: string,
    accommodationData: AddAccommodationInput,
    rooms: AddRoomInput[],
    organizationId: string
  ): Promise<QuotedAccommodation> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Validation métier : vérifier que checkOutDate > checkInDate
    if (accommodationData.checkOutDate <= accommodationData.checkInDate) {
      throw new Error(
        "La date de départ doit être postérieure à la date d'arrivée"
      );
    }

    // Validation : au moins une chambre requise
    if (rooms.length === 0) {
      throw new Error(
        "Au moins une chambre est requise pour l'hébergement"
      );
    }

    // Ajouter l'hébergement avec les chambres (transaction atomique)
    const accommodation = await addAccommodationToQuote(
      quoteId,
      accommodationData,
      rooms,
      organizationId
    );

    // Recalculer le prix total (déjà fait dans addAccommodationToQuote mais on le refait pour être sûr)
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return accommodation;
  },

  /**
   * Met à jour un hébergement dans un devis
   * Ne modifie que les métadonnées (dates, prix total) pas les chambres
   */
  async updateAccommodation(
    quotedAccommodationId: string,
    quoteId: string,
    data: UpdateAccommodationInput,
    organizationId: string
  ): Promise<QuotedAccommodation> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Validation des dates si modifiées
    if (data.checkInDate && data.checkOutDate) {
      if (data.checkOutDate <= data.checkInDate) {
        throw new Error(
          "La date de départ doit être postérieure à la date d'arrivée"
        );
      }
    }

    // Mettre à jour l'hébergement
    const accommodation = await updateQuotedAccommodation(
      quotedAccommodationId,
      data,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return accommodation;
  },

  /**
   * Supprime un hébergement d'un devis
   * Supprime automatiquement toutes les chambres associées (cascade)
   */
  async removeAccommodation(
    quotedAccommodationId: string,
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Supprimer l'hébergement (cascade sur les chambres)
    await removeAccommodationFromQuote(
      quotedAccommodationId,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);
  },

  // ============================================
  // ROOM MANAGEMENT
  // ============================================

  /**
   * Ajoute une chambre à un hébergement existant
   */
  async addRoom(
    quotedAccommodationId: string,
    quoteId: string,
    data: AddRoomInput,
    organizationId: string
  ): Promise<QuotedRoom> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Vérifier que l'hébergement existe dans ce devis
    await this.validateAccommodationExistsInQuote(
      quotedAccommodationId,
      quoteId,
      organizationId
    );

    // Ajouter la chambre
    const room = await addRoomToAccommodation(
      quotedAccommodationId,
      data,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return room;
  },

  /**
   * Met à jour une chambre dans un hébergement
   */
  async updateRoom(
    quotedRoomId: string,
    quoteId: string,
    data: UpdateRoomInput,
    organizationId: string
  ): Promise<QuotedRoom> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Mettre à jour la chambre
    const room = await updateQuotedRoom(
      quotedRoomId,
      data,
      organizationId
    );

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return room;
  },

  // ============================================
  // VALIDATION HELPERS
  // ============================================

  /**
   * Valide qu'un devis peut être modifié
   * Un devis ne peut être modifié que s'il est en DRAFT ou SENT
   */
  async validateQuoteIsModifiable(
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (quote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de modifier un devis accepté. Créez un nouveau devis."
      );
    }

    if (quote.status === "REJECTED") {
      throw new Error(
        "Impossible de modifier un devis rejeté. Créez un nouveau devis."
      );
    }

    if (quote.status === "EXPIRED") {
      throw new Error(
        "Impossible de modifier un devis expiré. Créez un nouveau devis."
      );
    }
  },

  /**
   * Valide qu'un vol existe dans un devis
   */
  async validateFlightExistsInQuote(
    quotedFlightId: string,
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    const flightExists = quote.quotedFlights.some(
      (f) => f.id === quotedFlightId
    );

    if (!flightExists) {
      throw new Error("Vol introuvable dans ce devis");
    }
  },

  /**
   * Valide qu'un hébergement existe dans un devis
   */
  async validateAccommodationExistsInQuote(
    quotedAccommodationId: string,
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    const accommodationExists = quote.quotedAccommodations.some(
      (a) => a.id === quotedAccommodationId
    );

    if (!accommodationExists) {
      throw new Error("Hébergement introuvable dans ce devis");
    }
  },

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Ajoute plusieurs vols à un devis en une seule opération
   */
  async addMultipleFlights(
    quoteId: string,
    flights: AddFlightInput[],
    organizationId: string
  ): Promise<QuotedFlight[]> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Ajouter tous les vols
    const addedFlights: QuotedFlight[] = [];
    for (const flightData of flights) {
      const flight = await addFlightToQuote(quoteId, flightData, organizationId);
      addedFlights.push(flight);
    }

    // Recalculer le prix total une seule fois
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return addedFlights;
  },

  /**
   * Ajoute plusieurs transferts à un devis en une seule opération
   */
  async addMultipleTransfers(
    quoteId: string,
    transfers: AddTransferInput[],
    organizationId: string
  ): Promise<QuotedTransfer[]> {
    // Validation
    await this.validateQuoteIsModifiable(quoteId, organizationId);

    // Ajouter tous les transferts
    const addedTransfers: QuotedTransfer[] = [];
    for (const transferData of transfers) {
      // Valider le vol lié si présent
      if (transferData.linkedFlightId) {
        await this.validateFlightExistsInQuote(
          transferData.linkedFlightId,
          quoteId,
          organizationId
        );
      }

      const transfer = await addTransferToQuote(
        quoteId,
        transferData,
        organizationId
      );
      addedTransfers.push(transfer);
    }

    // Recalculer le prix total une seule fois
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    return addedTransfers;
  },
};
