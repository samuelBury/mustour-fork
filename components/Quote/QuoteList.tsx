"use client";

import { useState, useCallback } from "react";
import { useReservationQuotes, useQuoteDetails } from "@/hooks/useQuote";
import Button from "@/components/Button";
import { ProductNoteEditor } from "@/components/Quote/ProductNoteEditor";
import { useProductNotes } from "@/hooks/useProductNotes";
import { formatFullDate } from "@/utils/date";
import { QuoteStatus } from "@prisma/client";
import type { QuotedFlight, QuotedTransfer, QuotedAccommodation, QuotedRoom, Prisma } from "@prisma/client";
import type {
  FlightSnapshot,
  TransferSnapshot,
  AccommodationSnapshot,
  RoomSnapshot,
  QuotePassengerAssignment,
  QuoteWithProducts,
} from "@/types/quote";
import type { PassengerInfo } from "@/types/reservation/passengerSelection";
import {
  FileText,
  Copy,
  Check,
  X,
  Trash2,
  ChevronDown,
  ChevronUp,
  Plane,
  Bus,
  Hotel,
  Loader2,
  Mail,
  Phone,
  User,
  StickyNote,
  Calendar,
  Star,
} from "lucide-react";

interface QuoteListProps {
  reservationId: string;
}

const STATUS_CONFIG = {
  DRAFT: { label: "Brouillon", color: "bg-gray-100 text-gray-800" },
  SENT: { label: "Envoyé", color: "bg-blue-100 text-blue-800" },
  ACCEPTED: { label: "Accepté", color: "bg-green-100 text-green-800" },
  REJECTED: { label: "Rejeté", color: "bg-red-100 text-red-800" },
  EXPIRED: { label: "Expiré", color: "bg-orange-100 text-orange-800" },
};

// ============================================
// PARSING & FORMATTING FUNCTIONS
// ============================================

/**
 * Parse les donnees JSON d'un vol en FlightSnapshot
 * Valide les champs obligatoires avant de retourner l'objet
 */
const parseFlightData = (data: Prisma.JsonValue): FlightSnapshot | null => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const obj = data as Record<string, unknown>;

  // Validation des champs obligatoires pour un vol
  if (!obj.departureDate || !obj.departureAirport) return null;

  return obj as FlightSnapshot;
};

/**
 * Parse les donnees JSON d'un transfert en TransferSnapshot
 * Valide les champs obligatoires avant de retourner l'objet
 */
const parseTransferData = (data: Prisma.JsonValue): TransferSnapshot | null => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const obj = data as Record<string, unknown>;

  // Validation des champs obligatoires pour un transfert
  if (!obj.departureCity || !obj.arrivalCity) return null;

  return obj as TransferSnapshot;
};

/**
 * Parse les donnees JSON d'un hebergement en AccommodationSnapshot
 */
const parseAccommodationData = (
  data: Prisma.JsonValue
): AccommodationSnapshot | null => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data as AccommodationSnapshot;
};

/**
 * Parse les donnees JSON d'une chambre en RoomSnapshot
 */
const parseRoomData = (data: Prisma.JsonValue): RoomSnapshot | null => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data as RoomSnapshot;
};

/**
 * Parse les donnees JSON des assignations de passagers
 * Retourne un tableau vide si les donnees ne sont pas valides
 * Note: Le double cast est necessaire car Prisma.JsonArray n'est pas directement
 * compatible avec nos types metier
 */
const parsePassengerAssignments = (
  data: Prisma.JsonValue
): QuotePassengerAssignment[] => {
  if (!data || !Array.isArray(data)) return [];
  return data as unknown as QuotePassengerAssignment[];
};

const formatPrice = (price: number): string => {
  return `${price.toFixed(0)}€`;
};

const formatShortDate = (dateStr: string): string => {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
    });
  } catch {
    return dateStr;
  }
};

// ============================================
// COMPACT LINE COMPONENTS
// ============================================

interface FlightLineProps {
  flight: QuotedFlight;
  allPassengers: PassengerInfo[];
  onNotesUpdated?: () => void;
}

const FlightLine = ({
  flight,
  allPassengers,
  onNotesUpdated,
}: FlightLineProps) => {
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const flightData = parseFlightData(flight.flightData);
  const passengers = parsePassengerAssignments(flight.selectedSeats);

  const { updateNotes, isUpdating } = useProductNotes({
    productId: flight.id,
    productType: "flight",
    initialNotes: flight.notes,
    onSuccess: onNotesUpdated,
  });

  if (!flightData) return null;

  return (
    <div className="py-2">
      <div className="flex items-center gap-2 text-sm">
        <Plane className="w-4 h-4 text-blue-500 flex-shrink-0" />
        <span className="font-medium">
          {flightData.departureAirportName || flightData.departureAirport} →{" "}
          {flightData.arrivalAirportName || flightData.arrivalAirport}
        </span>
        <span className="text-gray-500">
          {formatShortDate(flightData.departureDate)}
          {flightData.departureTime && ` ${flightData.departureTime}`}
        </span>
        <Button
          onClick={() => setShowNoteEditor(!showNoteEditor)}
          variant="transparent"
          size="sm"
          icon={StickyNote}
          className={`p-1 ${flight.notes ? "text-blue-600" : "text-gray-400"}`}
          iconClassName="w-4 h-4"
          title={flight.notes ? "Modifier la note" : "Ajouter une note"}
        />
        <span className="ml-auto font-medium">{formatPrice(flight.price)}</span>
      </div>
      {passengers.length > 0 && (
        <div className="ml-6 mt-1 text-xs text-gray-600 flex flex-wrap gap-x-3">
          {passengers.map((p, i) => (
            <span key={i}>
              {p.firstName} {p.lastName} ({p.ageTypeLabel || p.passengerType}){" "}
              {formatPrice(p.price)}
            </span>
          ))}
        </div>
      )}
      {/* Note display when collapsed */}
      {flight.notes && !showNoteEditor && (
        <div className="ml-6 mt-1 text-xs text-gray-500 italic">
          Note: {flight.notes}
        </div>
      )}
      {/* Note editor */}
      {showNoteEditor && (
        <div className="ml-6 mt-2">
          <ProductNoteEditor
            notes={flight.notes || ""}
            passengers={allPassengers}
            onSave={updateNotes}
            isLoading={isUpdating}
            placeholder="Ajouter une note pour ce vol..."
          />
        </div>
      )}
    </div>
  );
};

interface TransferLineProps {
  transfer: QuotedTransfer;
  allPassengers: PassengerInfo[];
  onNotesUpdated?: () => void;
}

const TransferLine = ({
  transfer,
  allPassengers,
  onNotesUpdated,
}: TransferLineProps) => {
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const transferData = parseTransferData(transfer.transferData);
  const passengers = parsePassengerAssignments(transfer.selectedSeats);

  const { updateNotes, isUpdating } = useProductNotes({
    productId: transfer.id,
    productType: "transfer",
    initialNotes: transfer.notes,
    onSuccess: onNotesUpdated,
  });

  if (!transferData) return null;

  return (
    <div className="py-2">
      <div className="flex items-center gap-2 text-sm">
        <Bus className="w-4 h-4 text-green-500 flex-shrink-0" />
        <span className="font-medium">
          {transferData.departureCity} → {transferData.arrivalCity}
        </span>
        <span className="text-gray-500">
          {formatShortDate(transferData.departureDate)}
          {transferData.departureTime && ` ${transferData.departureTime}`}
        </span>
        <Button
          onClick={() => setShowNoteEditor(!showNoteEditor)}
          variant="transparent"
          size="sm"
          icon={StickyNote}
          className={`p-1 ${
            transfer.notes ? "text-blue-600" : "text-gray-400"
          }`}
          iconClassName="w-4 h-4"
          title={transfer.notes ? "Modifier la note" : "Ajouter une note"}
        />
        <span className="ml-auto font-medium">
          {formatPrice(transfer.price)}
        </span>
      </div>
      {passengers.length > 0 && (
        <div className="ml-6 mt-1 text-xs text-gray-600 flex flex-wrap gap-x-3">
          {passengers.map((p, i) => (
            <span key={i}>
              {p.firstName} {p.lastName} ({p.ageTypeLabel || p.passengerType}){" "}
              {formatPrice(p.price)}
            </span>
          ))}
        </div>
      )}
      {/* Note display when collapsed */}
      {transfer.notes && !showNoteEditor && (
        <div className="ml-6 mt-1 text-xs text-gray-500 italic">
          Note: {transfer.notes}
        </div>
      )}
      {/* Note editor */}
      {showNoteEditor && (
        <div className="ml-6 mt-2">
          <ProductNoteEditor
            notes={transfer.notes || ""}
            passengers={allPassengers}
            onSave={updateNotes}
            isLoading={isUpdating}
            placeholder="Ajouter une note pour ce transfert..."
          />
        </div>
      )}
    </div>
  );
};

// ============================================
// ACCOMMODATION LINE COMPONENT
// ============================================

interface AccommodationLineProps {
  accommodation: QuotedAccommodation & { quotedRooms: QuotedRoom[] };
}

const AccommodationLine = ({ accommodation }: AccommodationLineProps) => {
  const accommodationData = parseAccommodationData(accommodation.accommodationData);

  if (!accommodationData) return null;

  const checkIn = formatFullDate(accommodation.checkInDate);
  const checkOut = formatFullDate(accommodation.checkOutDate);

  // Calculer le nombre de nuits
  const nights = Math.ceil(
    (new Date(accommodation.checkOutDate).getTime() -
      new Date(accommodation.checkInDate).getTime()) /
      (1000 * 60 * 60 * 24)
  );

  return (
    <div className="py-2">
      <div className="flex items-start gap-2 text-sm">
        <Hotel className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">
              {accommodationData.hostingName}
            </span>
            {accommodationData.stars && (
              <span className="flex items-center gap-0.5 text-yellow-500">
                {Array.from({ length: accommodationData.stars }).map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-current" />
                ))}
              </span>
            )}
          </div>
          {accommodationData.city && (
            <div className="text-xs text-gray-500">
              {accommodationData.city}
              {accommodationData.country && `, ${accommodationData.country}`}
            </div>
          )}
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
            <Calendar className="w-3 h-3" />
            <span>
              {checkIn} → {checkOut} ({nights} nuit{nights > 1 ? "s" : ""})
            </span>
          </div>
        </div>
        <span className="font-medium">{formatPrice(accommodation.totalPrice)}</span>
      </div>

      {/* Liste des chambres */}
      {accommodation.quotedRooms.length > 0 && (
        <div className="ml-6 mt-2 space-y-2">
          {accommodation.quotedRooms.map((room) => {
            const roomData = parseRoomData(room.roomData);
            return (
              <div key={room.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>
                    {roomData?.roomTypeName || "Chambre"}
                    {room.quantity > 1 && ` x${room.quantity}`}
                  </span>
                  <span>{formatPrice(room.totalPrice)}</span>
                </div>

                {/* Détails des passagers par chambre */}
                {roomData?.assignedPassengers && roomData.assignedPassengers.length > 0 && (
                  <div className="ml-4 mt-1 space-y-1 text-xs">
                    <div className="font-medium text-gray-700">Passagers:</div>
                    {roomData.assignedPassengers.map((passenger) => (
                      <div key={passenger.passengerId} className="flex justify-between text-gray-600">
                        <span>
                          {passenger.firstName} {passenger.lastName}
                          {passenger.age && ` (${passenger.age} ans)`}
                          {passenger.outsideParentRoom && (
                            <span className="ml-1 text-xs text-orange-500">(seul)</span>
                          )}
                        </span>
                        <span className="font-medium">
                          {passenger.pricePerNight.toFixed(2)} EUR/nuit
                          {passenger.isSingleRoom && passenger.baseAdultPrice && (
                            <span className="ml-2 text-gray-500">
                              ({passenger.baseAdultPrice.toFixed(2)}€ +{" "}
                              {passenger.singleRoomSupplementPercent
                                ? `${passenger.singleRoomSupplementPercent}%`
                                : `${passenger.singleRoomFixedSupplement?.toFixed(2)}€`})
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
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

// ============================================
// CLIENT & PASSENGERS INFO
// ============================================

const ClientInfo = ({ quote }: { quote: QuoteWithProducts }) => {
  const client = quote.reservation.client || quote.reservation.temporaryClient;

  if (!client) return null;

  return (
    <div className="flex items-center gap-4 text-sm text-gray-700 pb-3 border-b mb-3">
      <div className="flex items-center gap-1.5">
        <User className="w-4 h-4 text-gray-400" />
        <span className="font-medium">
          {client.firstName} {client.lastName}
        </span>
      </div>
      {client.email && (
        <div className="flex items-center gap-1.5">
          <Mail className="w-4 h-4 text-gray-400" />
          <span>{client.email}</span>
        </div>
      )}
      {client.phone && (
        <div className="flex items-center gap-1.5">
          <Phone className="w-4 h-4 text-gray-400" />
          <span>{client.phone}</span>
        </div>
      )}
    </div>
  );
};

const PassengersSummary = ({ quote }: { quote: QuoteWithProducts }) => {
  // Collecter tous les passagers uniques de tous les vols
  const allPassengers = new Map<string, QuotePassengerAssignment>();

  quote.quotedFlights.forEach((flight) => {
    const passengers = parsePassengerAssignments(flight.selectedSeats);
    passengers.forEach((p) => {
      const key = `${p.passengerType}-${p.passengerIndex}`;
      if (!allPassengers.has(key)) {
        allPassengers.set(key, p);
      }
    });
  });

  if (allPassengers.size === 0) return null;

  const adults = Array.from(allPassengers.values()).filter(
    (p) => p.passengerType === "adult"
  );
  const children = Array.from(allPassengers.values()).filter(
    (p) => p.passengerType === "child"
  );
  const babies = Array.from(allPassengers.values()).filter(
    (p) => p.passengerType === "baby"
  );

  const formatPassengerList = (passengers: QuotePassengerAssignment[]) => {
    return passengers
      .map((p) => {
        if (p.firstName && p.lastName) {
          return `${p.firstName} ${p.lastName}`;
        }
        return null;
      })
      .filter(Boolean)
      .join(", ");
  };

  const parts: string[] = [];
  if (adults.length > 0) {
    const names = formatPassengerList(adults);
    parts.push(
      `${adults.length} adulte${adults.length > 1 ? "s" : ""}${
        names ? ` (${names})` : ""
      }`
    );
  }
  if (children.length > 0) {
    const names = formatPassengerList(children);
    parts.push(
      `${children.length} enfant${children.length > 1 ? "s" : ""}${
        names ? ` (${names})` : ""
      }`
    );
  }
  if (babies.length > 0) {
    const names = formatPassengerList(babies);
    parts.push(
      `${babies.length} bébé${babies.length > 1 ? "s" : ""}${
        names ? ` (${names})` : ""
      }`
    );
  }

  return (
    <div className="text-sm text-gray-600 mb-3">
      <span className="font-medium">Passagers:</span> {parts.join(", ")}
    </div>
  );
};

// ============================================
// QUOTE DETAILS (COMPACT)
// ============================================

const QuoteDetailsSection = ({
  quoteId,
  notes,
}: {
  quoteId: string;
  notes?: string | null;
}) => {
  const { quote, isLoading, mutate } = useQuoteDetails(quoteId);

  // Callback pour rafraichir les donnees apres modification des notes
  const handleNotesUpdated = useCallback(() => {
    mutate();
  }, [mutate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4 text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
        Chargement...
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="text-gray-500 text-sm py-2">
        Impossible de charger les détails
      </div>
    );
  }

  // Extraire tous les passagers uniques pour les passer aux composants de notes
  const allPassengersMap = new Map<string, PassengerInfo>();
  quote.quotedFlights.forEach((flight) => {
    const passengers = parsePassengerAssignments(flight.selectedSeats);
    passengers.forEach((p) => {
      const key = `${p.passengerType}-${p.passengerIndex}`;
      if (!allPassengersMap.has(key)) {
        allPassengersMap.set(key, {
          type: p.passengerType,
          index: p.passengerIndex,
          label: `${p.passengerType} ${p.passengerIndex + 1}`,
          firstName: p.firstName,
          lastName: p.lastName,
          age: p.age,
        });
      }
    });
  });
  const allPassengers = Array.from(allPassengersMap.values());

  const flightsAller = quote.quotedFlights.filter(
    (f) => f.direction === "aller"
  );
  const flightsRetour = quote.quotedFlights.filter(
    (f) => f.direction === "retour"
  );
  const flightsOther = quote.quotedFlights.filter(
    (f) => !f.direction || (f.direction !== "aller" && f.direction !== "retour")
  );

  const transfersAller = quote.quotedTransfers.filter(
    (t) => t.direction === "aller"
  );
  const transfersRetour = quote.quotedTransfers.filter(
    (t) => t.direction === "retour"
  );
  const transfersOther = quote.quotedTransfers.filter(
    (t) => !t.direction || (t.direction !== "aller" && t.direction !== "retour")
  );

  const hasProducts =
    quote.quotedFlights.length > 0 ||
    quote.quotedTransfers.length > 0 ||
    quote.quotedAccommodations.length > 0;

  return (
    <div className="space-y-2">
      {/* Client Info */}
      <ClientInfo quote={quote} />

      {/* Passengers Summary */}
      <PassengersSummary quote={quote} />

      {/* ALLER */}
      {(flightsAller.length > 0 || transfersAller.length > 0) && (
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
            Aller
          </div>
          <div className="divide-y divide-gray-100">
            {flightsAller.map((f) => (
              <FlightLine
                key={f.id}
                flight={f}
                allPassengers={allPassengers}
                onNotesUpdated={handleNotesUpdated}
              />
            ))}
            {transfersAller.length > 0 && (
              <div className="ml-4">
                <span className="text-gray-500 text-xs">Transferts</span>
                {transfersAller.map((t) => (
                  <TransferLine
                    key={t.id}
                    transfer={t}
                    allPassengers={allPassengers}
                    onNotesUpdated={handleNotesUpdated}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RETOUR */}
      {(flightsRetour.length > 0 || transfersRetour.length > 0) && (
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 mt-3">
            Retour
          </div>
          <div className="divide-y divide-gray-100">
            {flightsRetour.map((f) => (
              <FlightLine
                key={f.id}
                flight={f}
                allPassengers={allPassengers}
                onNotesUpdated={handleNotesUpdated}
              />
            ))}
            {transfersRetour.map((t) => (
              <TransferLine
                key={t.id}
                transfer={t}
                allPassengers={allPassengers}
                onNotesUpdated={handleNotesUpdated}
              />
            ))}
          </div>
        </div>
      )}

      {/* AUTRES (sans direction) */}
      {(flightsOther.length > 0 || transfersOther.length > 0) && (
        <div className="divide-y divide-gray-100">
          {flightsOther.map((f) => (
            <FlightLine
              key={f.id}
              flight={f}
              allPassengers={allPassengers}
              onNotesUpdated={handleNotesUpdated}
            />
          ))}
          {transfersOther.map((t) => (
            <TransferLine
              key={t.id}
              transfer={t}
              allPassengers={allPassengers}
              onNotesUpdated={handleNotesUpdated}
            />
          ))}
        </div>
      )}

      {/* HEBERGEMENTS */}
      {quote.quotedAccommodations.length > 0 && (
        <div className="mt-3">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
            Hébergement
          </div>
          <div className="divide-y divide-gray-100">
            {quote.quotedAccommodations.map((accommodation) => (
              <AccommodationLine
                key={accommodation.id}
                accommodation={accommodation}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!hasProducts && (
        <div className="text-center py-3 text-gray-500 text-sm">
          Ce devis ne contient pas encore de produits
        </div>
      )}

      {/* Notes */}
      {notes && (
        <div className="pt-2 mt-2 border-t text-sm">
          <span className="text-gray-500">Notes:</span> {notes}
        </div>
      )}
    </div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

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
    if (window.confirm("Accepter ce devis ? Les autres seront rejetés.")) {
      await acceptQuote(quoteId);
    }
  };

  const handleRejectQuote = async (quoteId: string) => {
    if (window.confirm("Rejeter ce devis ?")) {
      await rejectQuote(quoteId);
    }
  };

  const handleDeleteQuote = async (quoteId: string) => {
    if (window.confirm("Supprimer ce devis ?")) {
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
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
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

                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold">
                        Devis #{quote.quoteNumber}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                      {quote.totalPrice !== null && (
                        <span className="font-semibold text-gray-700">
                          {quote.totalPrice.toFixed(2)} {quote.currency}
                        </span>
                      )}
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
                    </Button>

                    {canAccept && (
                      <Button
                        type="button"
                        onClick={() => handleAcceptQuote(quote.id)}
                        className="flex items-center gap-1 text-sm bg-green-600 hover:bg-green-700"
                      >
                        <Check className="w-4 h-4" />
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
                      </Button>
                    )}
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t">
                    <QuoteDetailsSection
                      quoteId={quote.id}
                      notes={quote.notes}
                    />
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
