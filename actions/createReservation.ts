"use server";

import { reservationService } from "@/services/reservation/reservation.service";
import * as roomBookingService from "@/services/reservation/roomBooking.service";
import { logger } from "@/utils/logger";
import { validateSession } from "@/lib/lucia";
import {
  ReservationFormData,
  ReservationFormSchema,
} from "@/types/reservation";
import { HotelSelectionDataWithId } from "@/types/reservation/hotelSelection";

export async function createReservation(formData: ReservationFormData) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;

    const validatedData = ReservationFormSchema.parse(formData);

    if (!validatedData.clientId && !validatedData.temporaryClient) {
      return {
        success: false,
        error: "Un client doit être sélectionné ou créé",
      };
    }

    const reservation = await reservationService.createReservation({
      tripId: validatedData.tripId,
      clientId: validatedData.clientId,
      temporaryClient: validatedData.temporaryClient
        ? {
            firstName: validatedData.temporaryClient.firstName!,
            lastName: validatedData.temporaryClient.lastName!,
            email: validatedData.temporaryClient.email,
            phone: validatedData.temporaryClient.phone,
          }
        : undefined,
      flightSearchData: validatedData.flightSearchData,
      hotelSearchData: validatedData.hotelSearchData
        ? {
            ...validatedData.hotelSearchData,
            rooms: validatedData.hotelSearchData.rooms?.map((room) => ({
              roomType: room.roomType ?? "",
              adults: room.adults ?? 0,
              childrens: room.childrens,
              childrenAges: room.childrenAges,
              babies: room.babies,
              babiesAges: room.babiesAges,
            })),
          }
        : undefined,
      passengerData: validatedData.passengerData
        ? {
            adults: validatedData.passengerData.adults ?? 0,
            childrens: validatedData.passengerData.childrens,
            childrenAges: validatedData.passengerData.childrenAges,
            babies: validatedData.passengerData.babies,
            babiesAges: validatedData.passengerData.babiesAges,
          }
        : undefined,
      organizationId,
    });

    // Create room bookings if hotel selections are present
    if (validatedData.hotelSelections) {
      try {
        await roomBookingService.syncRoomBookings(
          reservation.id,
          validatedData.hotelSelections as HotelSelectionDataWithId[]
        );
      } catch (error) {
        logger({
          message: "Failed to create room bookings",
          context: { reservationId: reservation.id, error },
        }).error();
        // Don't fail the whole reservation if room bookings fail
        // The reservation is created, just log the error
      }
    }

    return {
      success: true,
      data: reservation,
    };
  } catch (error) {
    logger({
      message: "Failed to create reservation",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la création de la réservation",
    };
  }
}

export async function searchClients(search: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const clients = await reservationService.searchClients(
      organizationId,
      search
    );

    return {
      success: true,
      data: clients,
    };
  } catch (error) {
    logger({
      message: "Failed to search clients",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la recherche de clients",
    };
  }
}

export async function searchTrips(search: string) {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const trips = await reservationService.searchTrips(organizationId, search);

    return {
      success: true,
      data: trips,
    };
  } catch (error) {
    logger({
      message: "Failed to search trips",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la recherche de voyages",
    };
  }
}

export async function getLatestTrips() {
  try {
    const { user } = await validateSession();
    if (!user?.organizationId) {
      return { success: false, error: "Non autorisé" };
    }

    const organizationId = user.organizationId;
    const trips = await reservationService.getLatestTrips(organizationId);

    return {
      success: true,
      data: trips,
    };
  } catch (error) {
    logger({
      message: "Failed to get latest trips",
      context: error,
    }).error();
    return {
      success: false,
      error: "Erreur lors de la récupération des derniers voyages",
    };
  }
}
