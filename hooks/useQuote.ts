"use client";

import useSWR from "swr";
import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import {
  getReservationQuotesAction,
  getQuoteDetailsAction,
  createQuoteAction,
  duplicateQuoteAction,
  acceptQuoteAction,
  rejectQuoteAction,
  deleteQuoteAction,
} from "@/actions/quoteActions";
import type { QuoteWithProducts } from "@/types/quote";
import type { ReservationSelections } from "@/types/reservation/passengerSelection";
import { isError, isSuccess } from "@/lib/actions/types";

/**
 * Hook pour gérer les devis d'une réservation
 */
export const useReservationQuotes = (reservationId: string) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);

  // Charger tous les devis de la réservation
  const {
    data: quotes,
    error,
    isLoading,
    mutate,
  } = useSWR(reservationId ? `quotes-${reservationId}` : null, async () => {
    const result = await getReservationQuotesAction(reservationId);
    if (isError(result)) {
      throw new Error(result.error);
    }
    return result.data;
  });

  /**
   * Crée un nouveau devis
   */
  const createQuote = async (data?: {
    flightSearchData?: Record<string, unknown>;
    hotelSearchData?: Record<string, unknown>;
    transferSearchData?: Record<string, unknown>;
    passengerData?: {
      adults: number;
      children?: number;
      childrenAges?: number[];
      babies?: number;
      babiesAges?: number[];
    };
    passengerSelections?: ReservationSelections;
    notes?: string;
    validUntil?: Date;
  }) => {
    setIsCreating(true);
    try {
      const result = await createQuoteAction({
        reservationId,
        ...data,
      });

      if (isSuccess(result)) {
        toast({
          title: "Devis créé !",
          description: `Le devis #${result.data.quoteNumber} a été créé avec succès`,
        });
        mutate(); // Recharger la liste des devis
        return result.data;
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      console.error("Error creating quote:", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  /**
   * Duplique un devis existant
   */
  const duplicateQuote = async (sourceQuoteId: string) => {
    setIsDuplicating(true);
    try {
      const result = await duplicateQuoteAction(sourceQuoteId);

      if (isSuccess(result)) {
        toast({
          title: "Devis dupliqué !",
          description: `Le devis #${result.data.quoteNumber} a été créé par duplication`,
        });
        mutate(); // Recharger la liste des devis
        return result.data;
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      console.error("Error duplicating quote:", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsDuplicating(false);
    }
  };

  /**
   * Accepte un devis
   */
  const acceptQuote = async (quoteId: string) => {
    try {
      const result = await acceptQuoteAction(quoteId);

      if (isSuccess(result)) {
        toast({
          title: "Devis accepté !",
          description:
            "Le devis a été accepté. Les autres devis ont été rejetés.",
        });
        mutate(); // Recharger la liste des devis
        return result.data;
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      console.error("Error accepting quote:", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
      return null;
    }
  };

  /**
   * Rejette un devis
   */
  const rejectQuote = async (quoteId: string) => {
    try {
      const result = await rejectQuoteAction(quoteId);

      if (isSuccess(result)) {
        toast({
          title: "Devis rejeté",
          description: "Le devis a été rejeté",
        });
        mutate(); // Recharger la liste des devis
        return result.data;
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      console.error("Error rejecting quote:", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
      return null;
    }
  };

  /**
   * Supprime un devis
   */
  const deleteQuote = async (quoteId: string) => {
    try {
      const result = await deleteQuoteAction(quoteId);

      if (isSuccess(result)) {
        toast({
          title: "Devis supprimé",
          description: "Le devis a été supprimé avec succès",
        });
        mutate(); // Recharger la liste des devis
        return true;
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error("Error deleting quote:", error);
      toast({
        title: "Erreur",
        description: "Une erreur inattendue est survenue",
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    quotes: quotes || [],
    isLoading,
    error,
    isCreating,
    isDuplicating,
    createQuote,
    duplicateQuote,
    acceptQuote,
    rejectQuote,
    deleteQuote,
    mutate,
  };
};

/**
 * Hook pour gérer un devis spécifique avec ses produits
 */
export const useQuoteDetails = (quoteId: string | null) => {
  const {
    data: quote,
    error,
    isLoading,
    mutate,
  } = useSWR<QuoteWithProducts | null>(
    quoteId ? `quote-${quoteId}` : null,
    async () => {
      if (!quoteId) return null;
      const result = await getQuoteDetailsAction(quoteId);
      if (isError(result)) {
        throw new Error(result.error);
      }
      return result.data;
    }
  );

  return {
    quote,
    isLoading,
    error,
    mutate,
  };
};
