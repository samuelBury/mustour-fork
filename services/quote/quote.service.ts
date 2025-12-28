import {
  createQuote,
  createQuoteWithProducts,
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
import { calculateRoomPriceForPassengers } from "@/components/Reservation/HotelSearchForm/roomPriceCalculator";
import type {
  CreateQuoteWithSelectionsInput,
  UpdateQuoteInput,
  QuoteWithProducts,
  QuotePassengerAssignment,
  FlightSnapshot,
  TransferSnapshot,
  AccommodationSnapshot,
  QuoteRoomPassengerAssignment,
  AgeCombination,
  AddAccommodationInput,
  AddRoomInput,
} from "@/types/quote";
import type {
  PassengerInfo,
  FlightPassengerSelection,
} from "@/types/reservation/passengerSelection";
import { QuoteStatus } from "@prisma/client";

/**
 * Helpers internes du service
 */

/**
 * Convertit FlightSearchResult en FlightSnapshot pour stockage
 */
const buildFlightSnapshot = (
  selection: FlightPassengerSelection
): FlightSnapshot => {
  const flight = selection.flightSnapshot;
  if (!flight) {
    // Fallback si pas de snapshot
    return {
      flightNumber: "",
      airline: "",
      departureAirport: selection.departureCity || "",
      departureAirportName: selection.departureCity || "",
      arrivalAirport: selection.arrivalCity || "",
      arrivalAirportName: selection.arrivalCity || "",
      departureDate: selection.departureDate || "",
      departureTime: "",
      arrivalDate: "",
      arrivalTime: "",
    };
  }

  return {
    flightNumber: flight.transportNumber || "",
    airline: flight.transportCompany || "",
    departureAirport: flight.departureLocation || "",
    departureAirportName: flight.departureCity || "",
    arrivalAirport: flight.arrivalLocation || "",
    arrivalAirportName: flight.arrivalCity || "",
    departureDate: flight.departureDate?.toString() || "",
    departureTime: flight.departureTime || "",
    arrivalDate: flight.arrivalDate?.toString() || "",
    arrivalTime: flight.arrivalTime || "",
    availableSeats: flight.availableSeats,
  };
};

/**
 * Convertit FlightSearchResult en TransferSnapshot pour stockage
 */
const buildTransferSnapshot = (
  selection: FlightPassengerSelection
): TransferSnapshot => {
  const flight = selection.flightSnapshot;
  if (!flight) {
    return {
      vehicleType: "autocar",
      capacity: 0,
      departureCity: selection.departureCity || "",
      arrivalCity: selection.arrivalCity || "",
      departureDate: selection.departureDate || "",
    };
  }

  return {
    vehicleType: "autocar",
    capacity: flight.availableSeats || 0,
    departureCity: flight.departureCity || "",
    arrivalCity: flight.arrivalCity || "",
    departureDate: flight.departureDate?.toString() || "",
    departureTime: flight.departureTime,
    arrivalTime: flight.arrivalTime,
  };
};

/**
 * Enrichit les assignations de passagers avec leurs informations personnelles
 */
const enrichPassengerAssignments = (
  selection: FlightPassengerSelection,
  passengers: PassengerInfo[]
): QuotePassengerAssignment[] => {
  return selection.assignments.map((assignment) => {
    // Trouver le passager correspondant
    const passenger = passengers.find(
      (p) =>
        p.type === assignment.passengerType &&
        p.index === assignment.passengerIndex
    );

    return {
      passengerType: assignment.passengerType,
      passengerIndex: assignment.passengerIndex,
      firstName: passenger?.firstName,
      lastName: passenger?.lastName,
      age: passenger?.age,
      seatClass: assignment.seatClass,
      category: assignment.category,
      ageTypeId: assignment.ageTypeId,
      ageTypeLabel: assignment.ageTypeLabel,
      price: assignment.price,
    };
  });
};

/**
 * Extrait la combinaison d'âges depuis les assignations de passagers
 */
const extractAgeCombination = (
  passengers: QuoteRoomPassengerAssignment[]
): AgeCombination => {
  const adults = passengers.filter((p) =>
    p.ageTypeName.toLowerCase().includes("adult")
  ).length;

  const children = passengers.filter(
    (p) =>
      p.ageTypeName.toLowerCase().includes("child") ||
      p.ageTypeName.toLowerCase().includes("enfant")
  );

  const babies = passengers.filter(
    (p) =>
      p.ageTypeName.toLowerCase().includes("bebe") ||
      p.ageTypeName.toLowerCase().includes("baby")
  );

  return {
    adults,
    children: children.length,
    childrenAges: children.map((c) => c.age).filter(Boolean) as number[],
    babies: babies.length,
    babiesAges: babies.map((b) => b.age).filter(Boolean) as number[],
  };
};

/**
 * Valide qu'un devis existe et est accessible par l'organisation
 * @throws Error si le devis n'existe pas ou si l'accès est refusé
 */
const validateQuoteAccess = async (
  quoteId: string,
  organizationId: string
): Promise<QuoteWithProducts> => {
  const quote = await getQuoteById(quoteId, organizationId);

  if (!quote) {
    throw new Error("Devis introuvable ou accès refusé");
  }

  return quote;
};

/**
 * Récupère un devis mis à jour après une opération
 * @throws Error si le devis ne peut pas être récupéré
 */
const fetchUpdatedQuote = async (
  quoteId: string,
  organizationId: string
): Promise<QuoteWithProducts> => {
  const updatedQuote = await getQuoteById(quoteId, organizationId);

  if (!updatedQuote) {
    throw new Error("Erreur lors de la récupération du devis mis à jour");
  }

  return updatedQuote;
};

/**
 * Service de gestion des devis
 * Orchestre la logique métier pour la création, modification et validation des devis
 */
export const quoteService = {
  /**
   * Crée un nouveau devis pour une réservation
   * Génère automatiquement le numéro de devis et initialise les données
   * Si passengerSelections est fourni, crée automatiquement les QuotedFlight/Transfer
   */
  async createNewQuote(
    data: CreateQuoteWithSelectionsInput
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

    const {
      passengerSelections,
      passengers,
      wizardHotelSelections,
      ...quoteData
    } = data;

    // Si pas de sélections, créer un devis vide
    if (
      !passengerSelections ||
      (passengerSelections.flights.length === 0 &&
        passengerSelections.transfers.length === 0 &&
        (!wizardHotelSelections || wizardHotelSelections.length === 0))
    ) {
      const quote = await createQuote({
        ...quoteData,
        status: quoteData.status || "DRAFT",
      });
      return fetchUpdatedQuote(quote.id, data.organizationId);
    }

    // Préparer les données des vols avec les assignations enrichies
    const quotedFlightsData = passengerSelections.flights.map(
      (selection, index) => ({
        flightSnapshot: buildFlightSnapshot(selection),
        passengerAssignments: enrichPassengerAssignments(
          selection,
          passengers || []
        ),
        agreedPrice: selection.totalPrice,
        direction: selection.direction,
        order: index,
        notes: selection.notes,
      })
    );

    // Préparer les données des transferts avec les assignations enrichies
    const quotedTransfersData = passengerSelections.transfers.map(
      (selection, index) => ({
        transferSnapshot: buildTransferSnapshot(selection),
        passengerAssignments: enrichPassengerAssignments(
          selection,
          passengers || []
        ),
        agreedPrice: selection.totalPrice,
        direction: selection.direction,
        order: index,
        notes: selection.notes,
      })
    );

    // Préparer les données des hébergements depuis wizardHotelSelections
    const quotedAccommodationsData: AddAccommodationInput[] = [];

    if (wizardHotelSelections?.length) {
      for (const [index, hotelSelection] of wizardHotelSelections.entries()) {
        // Build accommodation snapshot
        const accommodationSnapshot: AccommodationSnapshot = {
          hostingName: hotelSelection.hotel.title,
          address: hotelSelection.hotel.address || "",
          city: hotelSelection.hotel.city || "",
          country: hotelSelection.hotel.country || "",
          stars: hotelSelection.hotel.stars,
          photos: hotelSelection.hotel.photo
            ? [hotelSelection.hotel.photo]
            : [],
        };

        // Convert each room selection to AddRoomInput format
        const rooms: AddRoomInput[] = hotelSelection.roomSelections.map(
          (roomSel) => {
            // Utiliser la fonction existante pour calculer les prix réels par passager
            const priceCalculation = calculateRoomPriceForPassengers(
              roomSel.room.prices,
              roomSel.assignedPassengers
            );

            // Mapper les résultats vers QuoteRoomPassengerAssignment
            const passengerAssignments: QuoteRoomPassengerAssignment[] =
              priceCalculation.passengers.map((passengerPrice) => {
                // Trouver le passager dans roomSel pour les infos basiques
                const roomPassenger = roomSel.assignedPassengers.find(
                  (p) => `${p.type}_${p.index}` === passengerPrice.passengerId
                );

                // Trouver le passager dans passengers (passengersFromHook) pour les IDs
                const fullPassenger = passengers?.find(
                  (p) =>
                    p.type === roomPassenger?.type &&
                    p.index === roomPassenger?.index
                );

                return {
                  passengerId: passengerPrice.passengerId,
                  id: passengerPrice.id, // ID du ReservationPassenger
                  linkedClientId: passengerPrice.linkedClientId,
                  isLinkedClient: passengerPrice.isLinkedClient,
                  firstName:
                    roomPassenger?.firstName || fullPassenger?.firstName,
                  lastName: roomPassenger?.lastName || fullPassenger?.lastName,
                  ageTypeId: passengerPrice.ageTypeId,
                  ageTypeName: passengerPrice.ageTypeName,
                  age: roomPassenger?.age || fullPassenger?.age,
                  position: passengerPrice.position,
                  outsideParentRoom: passengerPrice.isOutsideParentRoom,
                  pricePerNight: passengerPrice.pricePerNight,
                  totalPrice:
                    passengerPrice.pricePerNight * hotelSelection.nights,

                  // Détails du supplément individuel (déjà calculés par la fonction)
                  isSingleRoom: passengerPrice.isSingleRoomSupplement,
                  baseAdultPrice: passengerPrice.baseAdultPrice,
                  singleRoomSupplementPercent:
                    passengerPrice.singleRoomSupplementPercent,
                  singleRoomFixedSupplement:
                    passengerPrice.singleRoomFixedSupplement,
                };
              });

            // Build room snapshot with passenger data
            const roomSnapshot = {
              roomTypeName: roomSel.room.name,
              size: roomSel.room.size,
              capacity: roomSel.room.capacity,
              maxOccupancy: roomSel.room.maxOccupancy,
              view: roomSel.room.view,
              equipments: roomSel.room.equipmentOptions?.map((e) => e.label),
              photos: roomSel.room.photo ? [roomSel.room.photo] : [],
              assignedPassengers: passengerAssignments,
            };

            return {
              roomTypeId: roomSel.room.id,
              pricingDateId: roomSel.room.pricingDateId,
              roomSnapshot,
              ageCombination: extractAgeCombination(passengerAssignments),
              quantity: 1,
              pricePerNight: [],
              totalPrice:
                priceCalculation.totalPerNight * hotelSelection.nights,
              passengerAssignments,
            };
          }
        );

        // Add to accommodations array
        quotedAccommodationsData.push({
          accommodationSnapshot,
          checkInDate: new Date(hotelSelection.checkInDate),
          checkOutDate: new Date(hotelSelection.checkOutDate),
          totalPrice: hotelSelection.totalStayPrice,
          order: index,
          rooms,
        });
      }
    }

    // Créer le devis avec les produits en une seule transaction
    const quote = await createQuoteWithProducts({
      quoteData: {
        ...quoteData,
        status: quoteData.status || "DRAFT",
      },
      quotedFlights: quotedFlightsData,
      quotedTransfers: quotedTransfersData,
      quotedAccommodations: quotedAccommodationsData,
    });

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(quote.id, data.organizationId);

    // Récupérer le devis créé avec tous les produits
    return fetchUpdatedQuote(quote.id, data.organizationId);
  },

  /**
   * Duplique un devis existant avec tous ses produits
   * Crée un nouveau numéro de devis automatiquement
   */
  async duplicateExistingQuote(
    sourceQuoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    // Valider l'accès au devis source
    await validateQuoteAccess(sourceQuoteId, organizationId);

    // Dupliquer avec tous les produits
    const newQuote = await duplicateQuote(sourceQuoteId, organizationId);

    // Recalculer le prix total
    await calculateAndUpdateQuoteTotalPrice(newQuote.id, organizationId);

    return newQuote;
  },

  /**
   * Met à jour un devis (données générales : notes, validUntil, searchData, etc.)
   * Ne peut pas modifier un devis accepté
   * Pour changer le statut, utiliser acceptQuote(), rejectQuote() ou sendQuoteToClient()
   */
  async updateQuoteData(
    quoteId: string,
    data: UpdateQuoteInput,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    // Validation : ne pas modifier un devis accepté
    const existingQuote = await validateQuoteAccess(quoteId, organizationId);

    if (existingQuote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de modifier un devis accepté. Créez un nouveau devis."
      );
    }

    // Mettre à jour le devis
    await updateQuote(quoteId, data, organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    return fetchUpdatedQuote(quoteId, organizationId);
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
    const quote = await validateQuoteAccess(quoteId, organizationId);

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
    await updateQuoteStatus(quoteId, "ACCEPTED", organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    return fetchUpdatedQuote(quoteId, organizationId);
  },

  /**
   * Rejette un devis
   */
  async rejectQuote(
    quoteId: string,
    organizationId: string
  ): Promise<QuoteWithProducts> {
    const quote = await validateQuoteAccess(quoteId, organizationId);

    if (quote.status === "ACCEPTED") {
      throw new Error(
        "Impossible de rejeter un devis accepté. Il est déjà validé."
      );
    }

    await updateQuoteStatus(quoteId, "REJECTED", organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    return fetchUpdatedQuote(quoteId, organizationId);
  },

  /**
   * Supprime un devis
   * Ne peut pas supprimer un devis accepté
   */
  async deleteQuote(quoteId: string, organizationId: string): Promise<void> {
    const quote = await validateQuoteAccess(quoteId, organizationId);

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
  async getReservationQuotes(reservationId: string, organizationId: string) {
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
    await calculateAndUpdateQuoteTotalPrice(quoteId, organizationId);

    // Récupérer le devis mis à jour avec tous les produits
    return fetchUpdatedQuote(quoteId, organizationId);
  },

  /**
   * Vérifie si un devis peut être modifié
   */
  async canModifyQuote(
    quoteId: string,
    organizationId: string
  ): Promise<boolean> {
    try {
      const quote = await validateQuoteAccess(quoteId, organizationId);

      // Seuls les devis DRAFT et SENT peuvent être modifiés
      return quote.status === "DRAFT" || quote.status === "SENT";
    } catch {
      return false;
    }
  },

  /**
   * Obtient le prochain numéro de devis pour une réservation
   */
  async getNextQuoteNumber(reservationId: string): Promise<number> {
    return getNextQuoteNumber(reservationId);
  },
};
