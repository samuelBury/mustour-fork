"use client";

import useSWR from "swr";
import { useState, useCallback } from "react";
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
import type {
  ReservationSelections,
  PassengerInfo,
} from "@/types/reservation/passengerSelection";
import type { WizardHotelSelection } from "@/types/reservation/wizardHotelSelection";
import type { ActionResponse } from "@/lib/actions/types";
import { isError, isSuccess } from "@/lib/actions/types";

/**
 * Hook pour gerer les devis d'une reservation
 */
export const useReservationQuotes = (reservationId: string) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);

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
   * Execute une action sur un devis avec gestion des erreurs et toast
   */
  const executeQuoteAction = useCallback(
    async <T>(
      action: () => Promise<ActionResponse<T>>,
      successTitle: string,
      successDescription: string | ((data: T) => string)
    ): Promise<T | null> => {
      try {
        const result = await action();

        if (isSuccess(result)) {
          const description =
            typeof successDescription === "function"
              ? successDescription(result.data)
              : successDescription;
          toast({ title: successTitle, description });
          mutate();
          return result.data;
        }

        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return null;
      } catch {
        toast({
          title: "Erreur",
          description: "Une erreur inattendue est survenue",
          variant: "destructive",
        });
        return null;
      }
    },
    [mutate]
  );

  const createQuote = async (data?: {
    flightSearchData?: Record<string, unknown>;
    hotelSearchData?: Record<string, unknown>;
    transferSearchData?: Record<string, unknown>;
    passengerSelections?: ReservationSelections;
    passengers?: PassengerInfo[];
    wizardHotelSelections?: WizardHotelSelection[];
    notes?: string;
    validUntil?: Date;
  }) => {
    setIsCreating(true);
    try {
      return await executeQuoteAction(
        () => createQuoteAction({ reservationId, ...data }),
        "Devis cree !",
        (quote) => `Le devis #${quote.quoteNumber} a ete cree avec succes`
      );
    } finally {
      setIsCreating(false);
    }
  };

  const duplicateQuote = async (sourceQuoteId: string) => {
    setIsDuplicating(true);
    try {
      return await executeQuoteAction(
        () => duplicateQuoteAction(sourceQuoteId),
        "Devis duplique !",
        (quote) => `Le devis #${quote.quoteNumber} a ete cree par duplication`
      );
    } finally {
      setIsDuplicating(false);
    }
  };

  const acceptQuote = async (quoteId: string) => {
    return executeQuoteAction(
      () => acceptQuoteAction(quoteId),
      "Devis accepte !",
      "Le devis a ete accepte. Les autres devis ont ete rejetes."
    );
  };

  const rejectQuote = async (quoteId: string) => {
    return executeQuoteAction(
      () => rejectQuoteAction(quoteId),
      "Devis rejete",
      "Le devis a ete rejete"
    );
  };

  const deleteQuote = async (quoteId: string) => {
    const result = await executeQuoteAction(
      () => deleteQuoteAction(quoteId),
      "Devis supprime",
      "Le devis a ete supprime avec succes"
    );
    return result !== null;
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
