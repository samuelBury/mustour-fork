import {
  createQuote,
  updateQuote,
  updateQuoteStatus,
  deleteQuote,
  duplicateQuote,
  calculateAndUpdateQuoteTotalPrice,
} from "@/repository/quote/mutations";
import {
  getQuoteById,
  getQuotesByReservationId,
  getAcceptedQuote,
  getNextQuoteNumber,
} from "@/repository/quote/queries";
import type {
  CreateQuoteInput,
  UpdateQuoteInput,
  QuoteWithProducts,
} from "@/types/quote";
import { QuoteStatus } from "@prisma/client";

/**
 * Service de gestion des devis
 * Orchestre la logique métier pour la création, modification et validation des devis
 */
export const quoteService = {
  /**
   * Crée un nouveau devis pour une réservation
   * Génère automatiquement le numéro de devis et initialise les données
   */
  async createNewQuote(
    data: CreateQuoteInput
  ): Promise<QuoteWithProducts> {
    // Validation métier : vérifier que la réservation n'a pas déjà un devis accepté
    const existingAcceptedQuote = await getAcceptedQuote(
      data.reservationId,
      data.organizationId
    );

    if (existingAcceptedQuote) {
      throw new Error(
        "Cette réservation a déjà un devis accepté. Créez un nouveau devis en dupliquant le devis accepté."
      );
    }

    // Créer le devis avec le statut DRAFT par défaut
    const quote = await createQuote({
      ...data,
      status: data.status || "DRAFT",
    });

    // Récupérer le devis créé avec tous les produits
    const quoteWithProducts = await getQuoteById(quote.id, data.organizationId);
    if (!quoteWithProducts) {
      throw new Error("Erreur lors de la récupération du devis créé");
    }

    return quoteWithProducts;
  },

  /**
   * Duplique un devis existant avec tous ses produits
   * Crée un nouveau numéro de devis automatiquement
   */
  async duplicateExistingQuote(
    sourceQuoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    // Récupérer le devis source pour validation
    const sourceQuote = await getQuoteById(sourceQuoteId, organizationId);

    if (!sourceQuote) {
      throw new Error("Devis source introuvable ou accès refusé");
    }

    // Dupliquer avec tous les produits
    const newQuote = await duplicateQuote(sourceQuoteId, organizationId);

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(newQuote.id, organizationId);

    return newQuote;
  },

  /**
   * Met à jour les métadonnées d'un devis
   * Ne peut pas modifier un devis accepté
   */
  async updateQuoteMetadata(
    quoteId: string,
    data: UpdateQuoteInput,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    // Validation : ne pas modifier un devis accepté
    const existingQuote = await getQuoteById(quoteId, organizationId);

    if (!existingQuote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (existingQuote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de modifier un devis accepté. Créez un nouveau devis."
      );
    }

    // Mettre à jour le devis
    await updateQuote(quoteId, data, organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    const updatedQuote = await getQuoteById(quoteId, organizationId);
    if (!updatedQuote) {
      throw new Error("Erreur lors de la récupération du devis mis à jour");
    }

    return updatedQuote;
  },

  /**
   * Accepte un devis
   * Rejette automatiquement tous les autres devis de la réservation
   */
  async acceptQuote(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    // Validation métier
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (quote.status === "ACCEPTED") {
      throw new Error("Ce devis est déjà accepté");
    }

    if (quote.status === "REJECTED" || quote.status === "EXPIRED") {
      throw new Error(
        "Impossible d'accepter un devis rejeté ou expiré. Créez un nouveau devis."
      );
    }

    // Vérifier qu'il y a des produits dans le devis
    const hasProducts =
      quote.quotedFlights.length > 0 ||
      quote.quotedTransfers.length > 0 ||
      quote.quotedAccommodations.length > 0;

    if (!hasProducts) {
      throw new Error(
        "Impossible d'accepter un devis vide. Ajoutez des produits au devis."
      );
    }

    // Recalculer le prix total avant d'accepter
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    // Accepter le devis (rejette automatiquement les autres)
    await updateQuoteStatus(
      quoteId,
      "ACCEPTED",
      organizationId
    );

    // Récupérer le devis mis à jour avec tous les produits
    const acceptedQuote = await getQuoteById(quoteId, organizationId);
    if (!acceptedQuote) {
      throw new Error("Erreur lors de la récupération du devis accepté");
    }

    return acceptedQuote;
  },

  /**
   * Rejette un devis
   */
  async rejectQuote(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (quote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de rejeter un devis accepté. Il est déjà validé."
      );
    }

    await updateQuoteStatus(
      quoteId,
      "REJECTED",
      organizationId
    );

    // Récupérer le devis mis à jour avec tous les produits
    const rejectedQuote = await getQuoteById(quoteId, organizationId);
    if (!rejectedQuote) {
      throw new Error("Erreur lors de la récupération du devis rejeté");
    }

    return rejectedQuote;
  },

  /**
   * Envoie un devis au client
   * Change le statut de DRAFT à SENT
   */
  async sendQuoteToClient(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (quote.status !== "DRAFT") {
      throw new Error("Seuls les devis en brouillon peuvent être envoyés");
    }

    // Vérifier qu'il y a des produits
    const hasProducts =
      quote.quotedFlights.length > 0 ||
      quote.quotedTransfers.length > 0 ||
      quote.quotedAccommodations.length > 0;

    if (!hasProducts) {
      throw new Error(
        "Impossible d'envoyer un devis vide. Ajoutez des produits au devis."
      );
    }

    // Recalculer le prix total avant d'envoyer
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    await updateQuoteStatus(quoteId, "SENT", organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    const sentQuote = await getQuoteById(quoteId, organizationId);
    if (!sentQuote) {
      throw new Error("Erreur lors de la récupération du devis envoyé");
    }

    return sentQuote;
  },

  /**
   * Supprime un devis
   * Ne peut pas supprimer un devis accepté
   */
  async deleteQuote(
    quoteId: string,
    organizationId: string
  ): Promise<void> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      throw new Error("Devis introuvable ou accès refusé");
    }

    if (quote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de supprimer un devis accepté. Il fait partie de la réservation."
      );
    }

    await deleteQuote(quoteId, organizationId);
  },

  /**
   * Récupère tous les devis d'une réservation
   */
  async getReservationQuotes(
    reservationId: string,
    organizationId: string
  ) {
    return getQuotesByReservationId(reservationId, organizationId);
  },

  /**
   * Récupère un devis avec tous ses produits
   */
  async getQuoteDetails(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts | null> {
    return getQuoteById(quoteId, organizationId);
  },

  /**
   * Récupère le devis accepté d'une réservation
   */
  async getAcceptedReservationQuote(
    reservationId: string,
    organizationId: string
  ): Promise<QuoteWithProducts | null> {
    return getAcceptedQuote(reservationId, organizationId);
  },

  /**
   * Calcule et met à jour le prix total d'un devis
   */
  async recalculateQuotePrice(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    await calculateAndUpdateQuoteTotalPrice(
      quoteId,
      organizationId
    );

    // Récupérer le devis mis à jour avec tous les produits
    const updatedQuote = await getQuoteById(quoteId, organizationId);
    if (!updatedQuote) {
      throw new Error("Erreur lors de la récupération du devis mis à jour");
    }

    return updatedQuote;
  },

  /**
   * Vérifie si un devis peut être modifié
   */
  async canModifyQuote(
    quoteId: string,
    organizationId: string
  ): Promise<boolean> {
    const quote = await getQuoteById(quoteId, organizationId);

    if (!quote) {
      return false;
    }

    // Seuls les devis DRAFT et SENT peuvent être modifiés
    return quote.status === "DRAFT" || quote.status === "SENT";
  },

  /**
   * Obtient le prochain numéro de devis pour une réservation
   */
  async getNextQuoteNumber(reservationId: string): Promise<number> {
    return getNextQuoteNumber(reservationId);
  },
};
