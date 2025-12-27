import { db } from "@/lib/database/db";
import { QuoteStatus, Prisma } from "@prisma/client";

// ============================================
// HELPERS
// ============================================

/**
 * Convertit une valeur en InputJsonValue pour Prisma
 * Retourne undefined si la valeur est null ou undefined
 */
const toJsonValue = (data: unknown): Prisma.InputJsonValue | undefined => {
  if (data === undefined || data === null) return undefined;
  return data as Prisma.InputJsonValue;
};
import {
  CreateQuoteInput,
  UpdateQuoteInput,
  AddFlightInput,
  UpdateFlightInput,
  AddTransferInput,
  UpdateTransferInput,
  AddAccommodationInput,
  UpdateAccommodationInput,
  AddRoomInput,
  UpdateRoomInput,
  QuoteWithProducts,
  QuotedAccommodationWithRooms,
  QuotePassengerAssignment,
  FlightSnapshot,
  TransferSnapshot,
} from "@/types/quote";
import { getNextQuoteNumber } from "./queries";
import {
  verifyQuoteAccess,
  verifyReservationAccess,
  verifyAccommodationAccess,
} from "./helpers";

// ============================================
// A. GESTION DES QUOTES
// ============================================

/**
 * Crée un nouveau devis
 * @param data - Données du devis
 * @returns Le devis créé
 */
export const createQuote = async (data: CreateQuoteInput) => {
  const { organizationId, reservationId, status, ...quoteData } = data;

  // Vérifier que la réservation appartient à l'organisation
  await verifyReservationAccess(reservationId, organizationId);

  // Générer le numéro de devis
  const quoteNumber = await getNextQuoteNumber(reservationId);

  return db.quote.create({
    data: {
      reservationId,
      quoteNumber,
      status: status || "DRAFT",
      flightSearchData: toJsonValue(quoteData.flightSearchData),
      hotelSearchData: toJsonValue(quoteData.hotelSearchData),
      transferSearchData: toJsonValue(quoteData.transferSearchData),
      passengerData: toJsonValue(quoteData.passengerData),
      notes: quoteData.notes,
      validUntil: quoteData.validUntil,
    },
    include: {
      reservation: true,
    },
  });
};

/**
 * Interface pour créer un devis avec des produits en une transaction
 */
interface CreateQuoteWithProductsInput {
  quoteData: CreateQuoteInput;
  quotedFlights: Array<{
    flightSnapshot: FlightSnapshot;
    passengerAssignments: QuotePassengerAssignment[];
    agreedPrice: number;
    direction?: "aller" | "retour";
    order: number;
    tripFlightId?: string;
    notes?: string;
  }>;
  quotedTransfers: Array<{
    transferSnapshot: TransferSnapshot;
    passengerAssignments: QuotePassengerAssignment[];
    agreedPrice: number;
    direction?: "aller" | "retour";
    order: number;
    tripTransferId?: string;
    linkedFlightId?: string;
    notes?: string;
  }>;
  quotedAccommodations?: AddAccommodationInput[];
}

/**
 * Crée un devis avec ses produits (vols et transferts) en une seule transaction
 * @param data - Données du devis et des produits
 * @returns Le devis créé avec ses produits
 */
export const createQuoteWithProducts = async (
  data: CreateQuoteWithProductsInput
): Promise<QuoteWithProducts> => {
  const { quoteData, quotedFlights, quotedTransfers, quotedAccommodations } = data;
  const { organizationId, reservationId, status, ...restQuoteData } = quoteData;

  // Vérifier que la réservation appartient à l'organisation
  await verifyReservationAccess(reservationId, organizationId);

  // Générer le numéro de devis
  const quoteNumber = await getNextQuoteNumber(reservationId);

  // Transaction pour créer tout
  return db.$transaction(async (tx) => {
    // 1. Créer le devis
    const quote = await tx.quote.create({
      data: {
        reservationId,
        quoteNumber,
        status: status || "DRAFT",
        flightSearchData: toJsonValue(restQuoteData.flightSearchData),
        hotelSearchData: toJsonValue(restQuoteData.hotelSearchData),
        transferSearchData: toJsonValue(restQuoteData.transferSearchData),
        passengerData: toJsonValue(restQuoteData.passengerData),
        notes: restQuoteData.notes,
        validUntil: restQuoteData.validUntil,
      },
    });

    // 2. Créer tous les vols
    const createdFlights = await Promise.all(
      quotedFlights.map((flight) =>
        tx.quotedFlight.create({
          data: {
            quoteId: quote.id,
            tripFlightId: flight.tripFlightId,
            flightData: flight.flightSnapshot as Prisma.JsonObject,
            selectedSeats:
              flight.passengerAssignments as unknown as Prisma.JsonArray,
            price: flight.agreedPrice,
            direction: flight.direction,
            order: flight.order,
            notes: flight.notes,
          },
        })
      )
    );

    // 3. Créer tous les transferts
    const createdTransfers = await Promise.all(
      quotedTransfers.map((transfer) =>
        tx.quotedTransfer.create({
          data: {
            quoteId: quote.id,
            tripTransferId: transfer.tripTransferId,
            transferData: transfer.transferSnapshot as Prisma.JsonObject,
            selectedSeats: transfer.passengerAssignments
              ? (JSON.parse(JSON.stringify(transfer.passengerAssignments)) as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            direction: transfer.direction,
            linkedFlightId: transfer.linkedFlightId,
            price: transfer.agreedPrice,
            order: transfer.order,
            notes: transfer.notes,
          },
        })
      )
    );

    // 4. Créer tous les hébergements avec leurs chambres
    const createdAccommodations = quotedAccommodations?.length
      ? await Promise.all(
          quotedAccommodations.map(async (accommodationData) => {
            const { rooms = [], ...accData } = accommodationData;

            // Créer l'hébergement
            const accommodation = await tx.quotedAccommodation.create({
              data: {
                quoteId: quote.id,
                tripAccommodationId: accData.tripAccommodationId,
                accommodationData: accData.accommodationSnapshot as Prisma.JsonObject,
                pricingPeriodId: accData.pricingPeriodId,
                checkInDate: accData.checkInDate,
                checkOutDate: accData.checkOutDate,
                totalPrice: accData.totalPrice,
                order: accData.order,
              },
            });

            // Créer toutes les chambres
            const createdRooms = await Promise.all(
              rooms.map((room) =>
                tx.quotedRoom.create({
                  data: {
                    quotedAccommodationId: accommodation.id,
                    roomTypeId: room.roomTypeId,
                    pricingDateId: room.pricingDateId,
                    roomData: room.roomSnapshot as Prisma.JsonObject,
                    ageCombination: room.ageCombination as unknown as Prisma.JsonObject,
                    quantity: room.quantity,
                    pricePerNight: room.pricePerNight as unknown as Prisma.JsonObject,
                    totalPrice: room.totalPrice,
                    restauration: room.restauration as Prisma.JsonObject,
                    passengerAssignments: room.passengerAssignments
                      ? (room.passengerAssignments as unknown as Prisma.JsonObject)
                      : undefined,
                  },
                })
              )
            );

            return { ...accommodation, quotedRooms: createdRooms };
          })
        )
      : [];

    return {
      ...quote,
      quotedFlights: createdFlights,
      quotedTransfers: createdTransfers,
      quotedAccommodations: createdAccommodations,
    } as QuoteWithProducts;
  });
};

/**
 * Met à jour un devis (ne modifie pas les produits)
 * @param quoteId - ID du devis
 * @param data - Données à mettre à jour
 * @param organizationId - ID de l'organisation
 * @returns Le devis mis à jour
 */
export const updateQuote = async (
  quoteId: string,
  data: UpdateQuoteInput,
  organizationId: string
) => {
  return db.quote.update({
    where: {
      id: quoteId,
      reservation: {
        organizationId,
      },
    },
    data: {
      flightSearchData: toJsonValue(data.flightSearchData),
      hotelSearchData: toJsonValue(data.hotelSearchData),
      transferSearchData: toJsonValue(data.transferSearchData),
      passengerData: toJsonValue(data.passengerData),
      notes: data.notes,
      validUntil: data.validUntil,
    },
  });
};

/**
 * Met à jour le status d'un devis
 * Si ACCEPTED, met tous les autres devis de la réservation en REJECTED
 * @param quoteId - ID du devis
 * @param status - Nouveau status
 * @param organizationId - ID de l'organisation
 * @returns Le devis mis à jour
 */
export const updateQuoteStatus = async (
  quoteId: string,
  status: QuoteStatus,
  organizationId: string
) => {
  const quote = await verifyQuoteAccess(quoteId, organizationId);

  // Si le devis est accepté, rejeter tous les autres devis de la réservation
  if (status === "ACCEPTED") {
    return db.$transaction(async (tx) => {
      // Rejeter tous les autres devis
      await tx.quote.updateMany({
        where: {
          reservationId: quote.reservationId,
          id: { not: quoteId },
          status: { in: ["DRAFT", "SENT"] },
        },
        data: {
          status: "REJECTED",
        },
      });

      // Accepter le devis courant
      return tx.quote.update({
        where: { id: quoteId },
        data: { status: "ACCEPTED" },
      });
    });
  }

  // Sinon, simple mise à jour
  return db.quote.update({
    where: { id: quoteId },
    data: { status },
  });
};

/**
 * Supprime un devis (cascade sur tous les produits)
 * @param quoteId - ID du devis
 * @param organizationId - ID de l'organisation
 */
export const deleteQuote = async (
  quoteId: string,
  organizationId: string
) => {
  return db.quote.delete({
    where: {
      id: quoteId,
      reservation: {
        organizationId,
      },
    },
  });
};

/**
 * Duplique un devis complet (Quote + tous les produits)
 * @param sourceQuoteId - ID du devis source
 * @param organizationId - ID de l'organisation
 * @returns Le nouveau devis créé avec tous les produits
 */
export const duplicateQuote = async (
  sourceQuoteId: string,
  organizationId: string
): Promise<QuoteWithProducts> => {
  const sourceQuote = await db.quote.findFirst({
    where: {
      id: sourceQuoteId,
      reservation: {
        organizationId,
      },
    },
    include: {
      quotedFlights: true,
      quotedTransfers: true,
      quotedAccommodations: {
        include: {
          quotedRooms: true,
        },
      },
    },
  });

  if (!sourceQuote) {
    throw new Error("Source quote not found or access denied");
  }

  // Transaction pour copier tout
  return db.$transaction(async (tx) => {
    // 1. Créer le nouveau devis
    const newQuoteNumber = await getNextQuoteNumber(sourceQuote.reservationId);
    const newQuote = await tx.quote.create({
      data: {
        reservationId: sourceQuote.reservationId,
        quoteNumber: newQuoteNumber,
        status: "DRAFT",
        currency: sourceQuote.currency,
        totalPrice: sourceQuote.totalPrice,
        flightSearchData: sourceQuote.flightSearchData as Prisma.JsonObject,
        hotelSearchData: sourceQuote.hotelSearchData as Prisma.JsonObject,
        transferSearchData: sourceQuote.transferSearchData as Prisma.JsonObject,
        passengerData: sourceQuote.passengerData as Prisma.JsonObject,
        notes: sourceQuote.notes,
        validUntil: sourceQuote.validUntil,
      },
    });

    // 2. Copier tous les vols
    const copiedFlights = await Promise.all(
      sourceQuote.quotedFlights.map((flight) =>
        tx.quotedFlight.create({
          data: {
            quoteId: newQuote.id,
            tripFlightId: flight.tripFlightId,
            flightData: flight.flightData as Prisma.JsonObject,
            direction: flight.direction,
            selectedSeats: flight.selectedSeats as Prisma.JsonObject,
            price: flight.price,
            order: flight.order,
          },
        })
      )
    );

    // 3. Copier tous les transferts
    const copiedTransfers = await Promise.all(
      sourceQuote.quotedTransfers.map((transfer) =>
        tx.quotedTransfer.create({
          data: {
            quoteId: newQuote.id,
            tripTransferId: transfer.tripTransferId,
            transferData: transfer.transferData as Prisma.JsonObject,
            selectedSeats: transfer.selectedSeats,
            direction: transfer.direction,
            linkedFlightId: transfer.linkedFlightId,
            price: transfer.price,
            order: transfer.order,
          },
        })
      )
    );

    // 4. Copier tous les hébergements + chambres
    const copiedAccommodations = await Promise.all(
      sourceQuote.quotedAccommodations.map(async (accommodation) => {
        // Créer l'hébergement
        const newAccommodation = await tx.quotedAccommodation.create({
          data: {
            quoteId: newQuote.id,
            tripAccommodationId: accommodation.tripAccommodationId,
            accommodationData:
              accommodation.accommodationData as Prisma.JsonObject,
            pricingPeriodId: accommodation.pricingPeriodId,
            checkInDate: accommodation.checkInDate,
            checkOutDate: accommodation.checkOutDate,
            totalPrice: accommodation.totalPrice,
            order: accommodation.order,
          },
        });

        // Créer toutes les chambres
        const newRooms = await Promise.all(
          accommodation.quotedRooms.map((room) =>
            tx.quotedRoom.create({
              data: {
                quotedAccommodationId: newAccommodation.id,
                roomTypeId: room.roomTypeId,
                pricingDateId: room.pricingDateId,
                roomData: room.roomData as Prisma.JsonObject,
                ageCombination: room.ageCombination as unknown as Prisma.JsonObject,
                quantity: room.quantity,
                pricePerNight: room.pricePerNight as unknown as Prisma.JsonObject,
                totalPrice: room.totalPrice,
                restauration: room.restauration as Prisma.JsonObject,
                passengerAssignments: room.passengerAssignments as Prisma.JsonObject,
              },
            })
          )
        );

        return { ...newAccommodation, quotedRooms: newRooms };
      })
    );

    return {
      ...newQuote,
      quotedFlights: copiedFlights,
      quotedTransfers: copiedTransfers,
      quotedAccommodations: copiedAccommodations,
    } as QuoteWithProducts;
  });
};

// ============================================
// B. GESTION DES VOLS
// ============================================

/**
 * Ajoute un vol à un devis
 * @param quoteId - ID du devis
 * @param data - Données du vol
 * @param organizationId - ID de l'organisation
 * @returns Le vol créé
 */
export const addFlightToQuote = async (
  quoteId: string,
  data: AddFlightInput,
  organizationId: string
) => {
  // Vérifier que le devis appartient à l'organisation
  await verifyQuoteAccess(quoteId, organizationId);

  return db.quotedFlight.create({
    data: {
      quoteId,
      tripFlightId: data.tripFlightId,
      flightData: data.flightSnapshot as Prisma.JsonObject,
      selectedSeats: data.passengerAssignments as unknown as Prisma.JsonArray,
      price: data.agreedPrice,
      direction: data.direction,
      order: data.order,
    },
  });
};

/**
 * Met à jour un vol quoté
 * @param quotedFlightId - ID du vol quoté
 * @param data - Données à mettre à jour
 * @param organizationId - ID de l'organisation
 * @returns Le vol mis à jour
 */
export const updateQuotedFlight = async (
  quotedFlightId: string,
  data: UpdateFlightInput,
  organizationId: string
) => {
  return db.quotedFlight.update({
    where: {
      id: quotedFlightId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
    data: {
      selectedSeats: data.passengerAssignments
        ? (data.passengerAssignments as unknown as Prisma.JsonArray)
        : undefined,
      price: data.agreedPrice,
      order: data.order,
    },
  });
};

/**
 * Supprime un vol d'un devis
 * @param quotedFlightId - ID du vol quoté
 * @param organizationId - ID de l'organisation
 */
export const removeFlightFromQuote = async (
  quotedFlightId: string,
  organizationId: string
) => {
  return db.quotedFlight.delete({
    where: {
      id: quotedFlightId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
  });
};

/**
 * Met à jour les notes d'un vol quoté
 * @param quotedFlightId - ID du vol quoté
 * @param notes - Nouvelles notes
 * @param organizationId - ID de l'organisation
 * @returns Le vol mis à jour
 */
export const updateFlightNotes = async (
  quotedFlightId: string,
  notes: string,
  organizationId: string
) => {
  return db.quotedFlight.update({
    where: {
      id: quotedFlightId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
    data: {
      notes,
    },
  });
};

// ============================================
// C. GESTION DES TRANSFERTS
// ============================================

/**
 * Ajoute un transfert à un devis
 * @param quoteId - ID du devis
 * @param data - Données du transfert
 * @param organizationId - ID de l'organisation
 * @returns Le transfert créé
 */
export const addTransferToQuote = async (
  quoteId: string,
  data: AddTransferInput,
  organizationId: string
) => {
  await verifyQuoteAccess(quoteId, organizationId);

  return db.quotedTransfer.create({
    data: {
      quoteId,
      tripTransferId: data.tripTransferId,
      transferData: data.transferSnapshot as Prisma.JsonObject,
      direction: data.direction,
      linkedFlightId: data.linkedFlightId,
      price: data.agreedPrice,
      order: data.order,
    },
  });
};

/**
 * Met à jour un transfert quoté
 * @param quotedTransferId - ID du transfert quoté
 * @param data - Données à mettre à jour
 * @param organizationId - ID de l'organisation
 * @returns Le transfert mis à jour
 */
export const updateQuotedTransfer = async (
  quotedTransferId: string,
  data: UpdateTransferInput,
  organizationId: string
) => {
  return db.quotedTransfer.update({
    where: {
      id: quotedTransferId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
    data: {
      price: data.agreedPrice,
      order: data.order,
    },
  });
};

/**
 * Supprime un transfert d'un devis
 * @param quotedTransferId - ID du transfert quoté
 * @param organizationId - ID de l'organisation
 */
export const removeTransferFromQuote = async (
  quotedTransferId: string,
  organizationId: string
) => {
  return db.quotedTransfer.delete({
    where: {
      id: quotedTransferId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
  });
};

/**
 * Met à jour les notes d'un transfert quoté
 * @param quotedTransferId - ID du transfert quoté
 * @param notes - Nouvelles notes
 * @param organizationId - ID de l'organisation
 * @returns Le transfert mis à jour
 */
export const updateTransferNotes = async (
  quotedTransferId: string,
  notes: string,
  organizationId: string
) => {
  return db.quotedTransfer.update({
    where: {
      id: quotedTransferId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
    data: {
      notes,
    },
  });
};

// ============================================
// D. GESTION DES HÉBERGEMENTS + CHAMBRES
// ============================================

/**
 * Ajoute un hébergement avec ses chambres à un devis
 * @param quoteId - ID du devis
 * @param accommodationData - Données de l'hébergement
 * @param rooms - Données des chambres
 * @param organizationId - ID de l'organisation
 * @returns L'hébergement créé avec ses chambres
 */
export const addAccommodationToQuote = async (
  quoteId: string,
  accommodationData: AddAccommodationInput,
  rooms: AddRoomInput[],
  organizationId: string
): Promise<QuotedAccommodationWithRooms> => {
  await verifyQuoteAccess(quoteId, organizationId);

  return db.$transaction(async (tx) => {
    // Créer l'hébergement
    const accommodation = await tx.quotedAccommodation.create({
      data: {
        quoteId,
        tripAccommodationId: accommodationData.tripAccommodationId,
        accommodationData:
          accommodationData.accommodationSnapshot as Prisma.JsonObject,
        pricingPeriodId: accommodationData.pricingPeriodId,
        checkInDate: accommodationData.checkInDate,
        checkOutDate: accommodationData.checkOutDate,
        totalPrice: accommodationData.totalPrice,
        order: accommodationData.order,
      },
    });

    // Créer toutes les chambres
    const createdRooms = await Promise.all(
      rooms.map((room) =>
        tx.quotedRoom.create({
          data: {
            quotedAccommodationId: accommodation.id,
            roomTypeId: room.roomTypeId,
            pricingDateId: room.pricingDateId,
            roomData: room.roomSnapshot as Prisma.JsonObject,
            ageCombination: room.ageCombination as unknown as Prisma.JsonObject,
            quantity: room.quantity,
            pricePerNight: room.pricePerNight as unknown as Prisma.JsonObject,
            totalPrice: room.totalPrice,
            restauration: room.restauration as Prisma.JsonObject,
            passengerAssignments: room.passengerAssignments
              ? (room.passengerAssignments as unknown as Prisma.JsonObject)
              : undefined,
          },
        })
      )
    );

    return { ...accommodation, quotedRooms: createdRooms };
  });
};

/**
 * Met à jour un hébergement quoté
 * @param quotedAccommodationId - ID de l'hébergement quoté
 * @param data - Données à mettre à jour
 * @param organizationId - ID de l'organisation
 * @returns L'hébergement mis à jour
 */
export const updateQuotedAccommodation = async (
  quotedAccommodationId: string,
  data: UpdateAccommodationInput,
  organizationId: string
) => {
  return db.quotedAccommodation.update({
    where: {
      id: quotedAccommodationId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
    data,
  });
};

/**
 * Ajoute une chambre à un hébergement existant
 * @param quotedAccommodationId - ID de l'hébergement quoté
 * @param data - Données de la chambre
 * @param organizationId - ID de l'organisation
 * @returns La chambre créée
 */
export const addRoomToAccommodation = async (
  quotedAccommodationId: string,
  data: AddRoomInput,
  organizationId: string
) => {
  // Vérifier que l'hébergement appartient à l'organisation
  await verifyAccommodationAccess(quotedAccommodationId, organizationId);

  return db.quotedRoom.create({
    data: {
      quotedAccommodationId,
      roomTypeId: data.roomTypeId,
      roomData: data.roomSnapshot as Prisma.JsonObject,
      ageCombination: data.ageCombination as unknown as Prisma.JsonObject,
      quantity: data.quantity,
      pricePerNight: data.pricePerNight as unknown as Prisma.JsonObject,
      totalPrice: data.totalPrice,
      restauration: data.restauration as Prisma.JsonObject,
    },
  });
};

/**
 * Met à jour une chambre quotée
 * @param quotedRoomId - ID de la chambre quotée
 * @param data - Données à mettre à jour
 * @param organizationId - ID de l'organisation
 * @returns La chambre mise à jour
 */
export const updateQuotedRoom = async (
  quotedRoomId: string,
  data: UpdateRoomInput,
  organizationId: string
) => {
  return db.quotedRoom.update({
    where: {
      id: quotedRoomId,
      quotedAccommodation: {
        quote: {
          reservation: {
            organizationId,
          },
        },
      },
    },
    data: {
      quantity: data.quantity,
      pricePerNight: data.pricePerNight as unknown as Prisma.JsonObject,
      totalPrice: data.totalPrice,
      restauration: data.restauration as Prisma.JsonObject,
    },
  });
};

/**
 * Supprime un hébergement d'un devis (cascade sur les chambres)
 * @param quotedAccommodationId - ID de l'hébergement quoté
 * @param organizationId - ID de l'organisation
 */
export const removeAccommodationFromQuote = async (
  quotedAccommodationId: string,
  organizationId: string
) => {
  return db.quotedAccommodation.delete({
    where: {
      id: quotedAccommodationId,
      quote: {
        reservation: {
          organizationId,
        },
      },
    },
  });
};

// ============================================
// E. CALCUL DU PRIX TOTAL
// ============================================

/**
 * Calcule et met à jour le prix total d'un devis
 * @param quoteId - ID du devis
 * @param organizationId - ID de l'organisation
 * @returns Le devis mis à jour avec le nouveau prix total
 */
export const calculateAndUpdateQuoteTotalPrice = async (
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
    include: {
      quotedFlights: true,
      quotedTransfers: true,
      quotedAccommodations: true,
    },
  });

  if (!quote) {
    throw new Error("Quote not found or access denied");
  }

  // Somme de tous les prix
  const flightsTotal = quote.quotedFlights.reduce(
    (sum, flight) => sum + flight.price,
    0
  );
  const transfersTotal = quote.quotedTransfers.reduce(
    (sum, transfer) => sum + transfer.price,
    0
  );
  const accommodationsTotal = quote.quotedAccommodations.reduce(
    (sum, accommodation) => sum + accommodation.totalPrice,
    0
  );

  const totalPrice = flightsTotal + transfersTotal + accommodationsTotal;

  // Mettre à jour le devis
  return db.quote.update({
    where: { id: quoteId },
    data: { totalPrice },
  });
};
