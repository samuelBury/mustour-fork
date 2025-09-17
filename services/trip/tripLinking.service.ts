import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";

interface LinkFlightParams {
  flightId: string;
  tripId: string;
  direction?: string;
}

interface LinkAutocarParams {
  autocarId: string;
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
  async linkAutocarToTrip({ autocarId, tripId, direction }: LinkAutocarParams) {
    try {
      if (!autocarId || !tripId) {
        throw new Error("Autocar ID and Trip ID are required");
      }

      const transferDirection = direction === "retour" ? "RETOUR" : "ALLER";

      // Check if the link already exists to avoid duplicates
      const existingLink = await db.tripTransfer.findFirst({
        where: {
          tripId,
          autocarId,
          direction: transferDirection,
        },
      });

      if (existingLink) {
        logger({
          message: "Autocar already linked to trip",
          context: {
            autocarId,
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
          autocarId,
          direction: transferDirection,
          order: nextOrder,
        },
      });

      logger({
        message: "Successfully linked autocar to trip",
        context: {
          autocarId,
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
          autocarId,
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
