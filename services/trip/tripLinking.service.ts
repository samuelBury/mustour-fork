import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";

interface LinkFlightParams {
  flightId: string;
  tripId: string;
  direction?: string;
}

interface LinkAutocarParams {
  transfertId: string;
  tripId: string;
  direction?: string;
}

interface LinkHostingParams {
  hostingId: string;
  tripId: string;
}

class TripLinkingService {
  /**
   * Links a flight to a trip with automatic direction determination
   */
  async linkFlightToTrip({ flightId, tripId, direction }: LinkFlightParams) {
    try {
      if (!flightId || !tripId) {
        throw new Error("Flight ID and Trip ID are required");
      }

      const flightDirection = direction === "retour" ? "RETOUR" : "ALLER";

      // Check if the link already exists to avoid duplicates
      const existingLink = await db.tripFlight.findFirst({
        where: {
          tripId,
          flightId,
          direction: flightDirection,
        },
      });

      if (existingLink) {
        logger({
          message: "Flight already linked to trip",
          context: {
            flightId,
            tripId,
            direction: flightDirection,
          },
        }).info();
        return { success: true, data: existingLink };
      }

      // Get the maximum order for this direction to append at the end
      const maxOrderResult = await db.tripFlight.aggregate({
        where: {
          tripId,
          direction: flightDirection,
        },
        _max: {
          order: true,
        },
      });

      const nextOrder = (maxOrderResult._max.order ?? -1) + 1;

      const tripFlight = await db.tripFlight.create({
        data: {
          tripId,
          flightId,
          direction: flightDirection,
          order: nextOrder,
        },
      });

      logger({
        message: "Successfully linked flight to trip",
        context: {
          flightId,
          tripId,
          direction: flightDirection,
          order: nextOrder,
        },
      }).info();

      return { success: true, data: tripFlight };
    } catch (error) {
      logger({
        message: "Error linking flight to trip",
        context: {
          error,
          flightId,
          tripId,
          direction,
        },
      }).error();
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to link flight to trip",
      };
    }
  }

  /**
   * Links an autocar/transfer to a trip with automatic direction determination
   */
  async linkAutocarToTrip({
    transfertId,
    tripId,
    direction,
  }: LinkAutocarParams) {
    try {
      if (!transfertId || !tripId) {
        throw new Error("Transport ID and Trip ID are required");
      }

      const transferDirection = direction === "retour" ? "RETOUR" : "ALLER";

      // Check if the link already exists to avoid duplicates
      const existingLink = await db.tripTransfer.findFirst({
        where: {
          tripId,
          transfertId,
          direction: transferDirection,
        },
      });

      if (existingLink) {
        logger({
          message: "Autocar already linked to trip",
          context: {
            transfertId,
            tripId,
            direction: transferDirection,
          },
        }).info();
        return { success: true, data: existingLink };
      }

      // Get the maximum order for this direction to append at the end
      const maxOrderResult = await db.tripTransfer.aggregate({
        where: {
          tripId,
          direction: transferDirection,
        },
        _max: {
          order: true,
        },
      });

      const nextOrder = (maxOrderResult._max.order ?? -1) + 1;

      const tripTransfer = await db.tripTransfer.create({
        data: {
          tripId,
          transfertId,
          direction: transferDirection,
          order: nextOrder,
        },
      });

      logger({
        message: "Successfully linked autocar to trip",
        context: {
          transfertId,
          tripId,
          direction: transferDirection,
          order: nextOrder,
        },
      }).info();

      return { success: true, data: tripTransfer };
    } catch (error) {
      logger({
        message: "Error linking autocar to trip",
        context: {
          error,
          transfertId,
          tripId,
          direction,
        },
      }).error();
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to link autocar to trip",
      };
    }
  }

  /**
   * Gets all trips linked to a specific flight
   */
  async getFlightTrips(flightId: string) {
    try {
      const tripFlights = await db.tripFlight.findMany({
        where: { flightId },
        include: {
          trip: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: [{ direction: "asc" }, { order: "asc" }],
      });

      return {
        success: true,
        data: tripFlights.map((tf) => ({
          id: tf.id,
          tripId: tf.tripId,
          tripName: tf.trip.name || tf.trip.code || "Sans nom",
          tripCode: tf.trip.code,
          direction: tf.direction,
          order: tf.order,
        })),
      };
    } catch (error) {
      logger({
        message: "Error getting flight trips",
        context: { error, flightId },
      }).error();
      return {
        success: false,
        error: "Failed to get flight trips",
        data: [],
      };
    }
  }

  /**
   * Removes a specific flight-trip link
   */
  async unlinkFlightFromTrip(tripFlightId: string) {
    try {
      await db.tripFlight.delete({
        where: { id: tripFlightId },
      });

      logger({
        message: "Successfully unlinked flight from trip",
        context: { tripFlightId },
      }).info();

      return { success: true };
    } catch (error) {
      logger({
        message: "Error unlinking flight from trip",
        context: { error, tripFlightId },
      }).error();
      return {
        success: false,
        error: "Failed to unlink flight from trip",
      };
    }
  }

  /**
   * Updates or creates a flight-trip link
   */
  async updateOrCreateFlightLink({
    flightId,
    tripId,
    direction,
  }: LinkFlightParams) {
    try {
      const flightDirection = direction === "retour" ? "RETOUR" : "ALLER";

      // Check if link exists
      const existingLink = await db.tripFlight.findFirst({
        where: {
          flightId,
          tripId,
        },
      });

      if (existingLink) {
        // Update direction if different
        if (existingLink.direction !== flightDirection) {
          const updated = await db.tripFlight.update({
            where: { id: existingLink.id },
            data: { direction: flightDirection },
          });
          return { success: true, data: updated, updated: true };
        }
        return { success: true, data: existingLink, updated: false };
      }

      // Create new link
      return await this.linkFlightToTrip({ flightId, tripId, direction });
    } catch (error) {
      logger({
        message: "Error updating/creating flight link",
        context: { error, flightId, tripId, direction },
      }).error();
      return {
        success: false,
        error: "Failed to update/create flight link",
      };
    }
  }

  /**
   * Gets all trips linked to a specific hosting
   */
  async getHostingTrips(hostingId: string) {
    try {
      const tripAccommodations = await db.tripAccommodation.findMany({
        where: { hostingId },
        include: {
          trip: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: { order: "asc" },
      });

      return {
        success: true,
        data: tripAccommodations.map((ta) => ({
          id: ta.id,
          tripId: ta.tripId,
          tripName: ta.trip.name || ta.trip.code || "Sans nom",
          tripCode: ta.trip.code,
          order: ta.order,
        })),
      };
    } catch (error) {
      logger({
        message: "Error getting hosting trips",
        context: { error, hostingId },
      }).error();
      return {
        success: false,
        error: "Failed to get hosting trips",
        data: [],
      };
    }
  }

  /**
   * Removes a specific hosting-trip link
   */
  async unlinkHostingFromTrip(tripAccommodationId: string) {
    try {
      await db.tripAccommodation.delete({
        where: { id: tripAccommodationId },
      });

      logger({
        message: "Successfully unlinked hosting from trip",
        context: { tripAccommodationId },
      }).info();

      return { success: true };
    } catch (error) {
      logger({
        message: "Error unlinking hosting from trip",
        context: { error, tripAccommodationId },
      }).error();
      return {
        success: false,
        error: "Failed to unlink hosting from trip",
      };
    }
  }

  /**
   * Updates or creates a hosting-trip link
   */
  async updateOrCreateHostingLink({ hostingId, tripId }: LinkHostingParams) {
    try {
      // Check if link exists
      const existingLink = await db.tripAccommodation.findFirst({
        where: {
          hostingId,
          tripId,
        },
      });

      if (existingLink) {
        return { success: true, data: existingLink, updated: false };
      }

      // Create new link
      return await this.linkHostingToTrip({ hostingId, tripId });
    } catch (error) {
      logger({
        message: "Error updating/creating hosting link",
        context: { error, hostingId, tripId },
      }).error();
      return {
        success: false,
        error: "Failed to update/create hosting link",
      };
    }
  }

  /**
   * Links a hosting/accommodation to a trip
   */
  async linkHostingToTrip({ hostingId, tripId }: LinkHostingParams) {
    try {
      if (!hostingId || !tripId) {
        throw new Error("Hosting ID and Trip ID are required");
      }

      // Check if the link already exists to avoid duplicates
      const existingLink = await db.tripAccommodation.findFirst({
        where: {
          tripId,
          hostingId,
        },
      });

      if (existingLink) {
        logger({
          message: "Hosting already linked to trip",
          context: {
            hostingId,
            tripId,
          },
        }).info();
        return { success: true, data: existingLink };
      }

      // Get the maximum order to append at the end
      const maxOrderResult = await db.tripAccommodation.aggregate({
        where: {
          tripId,
        },
        _max: {
          order: true,
        },
      });

      const nextOrder = (maxOrderResult._max.order ?? -1) + 1;

      const tripAccommodation = await db.tripAccommodation.create({
        data: {
          tripId,
          hostingId,
          order: nextOrder,
        },
      });

      return { success: true, data: tripAccommodation };
    } catch (error) {
      logger({
        message: "Error linking hosting to trip",
        context: {
          error,
          hostingId,
          tripId,
        },
      }).error();
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to link hosting to trip",
      };
    }
  }
}

export const tripLinkingService = new TripLinkingService();
