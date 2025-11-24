"use client";

import { useState } from "react";
import { useReservationQuotes } from "@/hooks/useQuote";
import Button from "@/components/Button";
import { QuoteStatus } from "@prisma/client";
import {
  FileText,
  Copy,
  Check,
  X,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface QuoteListProps {
  reservationId: string;
}

const STATUS_CONFIG = {
  DRAFT: {
    label: "Brouillon",
    color: "bg-gray-100 text-gray-800",
  },
  SENT: {
    label: "Envoyé",
    color: "bg-blue-100 text-blue-800",
  },
  ACCEPTED: {
    label: "Accepté",
    color: "bg-green-100 text-green-800",
  },
  REJECTED: {
    label: "Rejeté",
    color: "bg-red-100 text-red-800",
  },
  EXPIRED: {
    label: "Expiré",
    color: "bg-orange-100 text-orange-800",
  },
};

export const QuoteList = ({ reservationId }: QuoteListProps) => {
  const {
    quotes,
    isLoading,
    isDuplicating,
    duplicateQuote,
    acceptQuote,
    rejectQuote,
    deleteQuote,
  } = useReservationQuotes(reservationId);

  const [expandedQuoteId, setExpandedQuoteId] = useState<string | null>(null);

  const handleDuplicateQuote = async (quoteId: string) => {
    await duplicateQuote(quoteId);
  };

  const handleAcceptQuote = async (quoteId: string) => {
    if (
      window.confirm(
        "Êtes-vous sûr de vouloir accepter ce devis ? Tous les autres devis seront rejetés."
      )
    ) {
      await acceptQuote(quoteId);
    }
  };

  const handleRejectQuote = async (quoteId: string) => {
    if (window.confirm("Êtes-vous sûr de vouloir rejeter ce devis ?")) {
      await rejectQuote(quoteId);
    }
  };

  const handleDeleteQuote = async (quoteId: string) => {
    if (
      window.confirm(
        "Êtes-vous sûr de vouloir supprimer ce devis ? Cette action est irréversible."
      )
    ) {
      await deleteQuote(quoteId);
    }
  };

  const toggleExpand = (quoteId: string) => {
    setExpandedQuoteId(expandedQuoteId === quoteId ? null : quoteId);
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white rounded-lg shadow">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-5 h-5 text-gray-600" />
          <h2 className="text-xl font-semibold">Devis</h2>
        </div>
        <p className="text-gray-500">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      {quotes.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <FileText className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <p>Aucun devis pour cette réservation</p>
          <p className="text-sm mt-1">
            Créez votre premier devis pour commencer
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map((quote) => {
            const isExpanded = expandedQuoteId === quote.id;
            const statusConfig = STATUS_CONFIG[quote.status as QuoteStatus];
            const canModify =
              quote.status === "DRAFT" || quote.status === "SENT";
            const canAccept =
              quote.status === "DRAFT" || quote.status === "SENT";
            const canDelete = quote.status !== "ACCEPTED";

            return (
              <div
                key={quote.id}
                className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleExpand(quote.id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </button>

                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg">
                          Devis #{quote.quoteNumber}
                        </h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded ${statusConfig.color}`}
                        >
                          {statusConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                        <span>
                          Créé le{" "}
                          {new Date(quote.createdAt).toLocaleDateString(
                            "fr-FR"
                          )}
                        </span>
                        {quote.totalPrice !== null && (
                          <span className="font-semibold">
                            {quote.totalPrice.toFixed(2)} {quote.currency}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => handleDuplicateQuote(quote.id)}
                      disabled={isDuplicating}
                      className="flex items-center gap-1 text-sm"
                      variant="outline"
                    >
                      <Copy className="w-4 h-4" />
                      Dupliquer
                    </Button>

                    {canAccept && (
                      <Button
                        type="button"
                        onClick={() => handleAcceptQuote(quote.id)}
                        className="flex items-center gap-1 text-sm bg-green-600 hover:bg-green-700"
                      >
                        <Check className="w-4 h-4" />
                        Accepter
                      </Button>
                    )}

                    {canModify && quote.status !== "ACCEPTED" && (
                      <Button
                        type="button"
                        onClick={() => handleRejectQuote(quote.id)}
                        className="flex items-center gap-1 text-sm"
                        variant="outline"
                      >
                        <X className="w-4 h-4" />
                        Rejeter
                      </Button>
                    )}

                    {canDelete && (
                      <Button
                        type="button"
                        onClick={() => handleDeleteQuote(quote.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
                        variant="outline"
                      >
                        <Trash2 className="w-4 h-4" />
                        Supprimer
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 mb-1">Vols</p>
                        <p className="font-semibold">0</p>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Transferts</p>
                        <p className="font-semibold">0</p>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Hébergements</p>
                        <p className="font-semibold">0</p>
                      </div>
                    </div>
                    {quote.notes && (
                      <div className="mt-3">
                        <p className="text-gray-600 text-sm mb-1">Notes</p>
                        <p className="text-sm">{quote.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
