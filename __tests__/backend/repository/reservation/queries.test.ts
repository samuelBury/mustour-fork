import { db } from "@/lib/database/db";
import {
  getReservationById,
  getReservations,
} from "@/repository/reservation/queries";
import {
  mockReservationWithClient,
  mockReservationWithTempClient,
  mockTrip,
  mockClient,
  mockTemporaryClient,
} from "@/__mocks__/reservation.fixtures";

jest.mock("@/lib/database/db");
const prismaMock = db as jest.Mocked<typeof db>;

describe("Reservation Repository - Queries", () => {
  const organizationId = "org-123";

  describe("getReservationById", () => {
    it("should return a reservation with client when it exists", async () => {
      const mockReservation = {
        ...mockReservationWithClient,
        trip: mockTrip,
        client: mockClient,
        temporaryClient: null,
        accommodations: [],
        flights: [],
        transfers: [],
      };

      (prismaMock.reservation.findFirst as jest.Mock).mockResolvedValue(
        mockReservation
      );

      const result = await getReservationById(
        mockReservationWithClient.id,
        organizationId
      );

      expect(result).toEqual(mockReservation);
      expect(prismaMock.reservation.findFirst).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithClient.id,
          organizationId,
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
          accommodations: {
            include: {
              tripAccommodation: {
                include: {
                  hosting: true,
                  pricingPeriod: true,
                },
              },
            },
          },
          roomBookings: true,
          flights: {
            include: {
              tripFlight: {
                include: {
                  flight: true,
                },
              },
            },
          },
          transfers: {
            include: {
              tripTransfer: {
                include: {
                  autocar: true,
                },
              },
            },
          },
        },
      });
    });

    it("should return a reservation with temporary client", async () => {
      const mockReservation = {
        ...mockReservationWithTempClient,
        trip: mockTrip,
        client: null,
        temporaryClient: mockTemporaryClient,
        accommodations: [],
        flights: [],
        transfers: [],
      };

      (prismaMock.reservation.findFirst as jest.Mock).mockResolvedValue(
        mockReservation
      );

      const result = await getReservationById(
        mockReservationWithTempClient.id,
        organizationId
      );

      expect(result).toEqual(mockReservation);
      expect(result?.temporaryClient).toBeDefined();
      expect(result?.client).toBeNull();
    });

    it("should return null when reservation does not exist", async () => {
      (prismaMock.reservation.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await getReservationById(
        "non-existent-id",
        organizationId
      );

      expect(result).toBeNull();
    });
  });

  describe("getReservations", () => {
    it("should return all reservations for organization", async () => {
      const mockReservations = [
        {
          ...mockReservationWithClient,
          trip: mockTrip,
          client: mockClient,
          temporaryClient: null,
        },
        {
          ...mockReservationWithTempClient,
          trip: mockTrip,
          client: null,
          temporaryClient: mockTemporaryClient,
        },
      ];

      (prismaMock.reservation.findMany as jest.Mock).mockResolvedValue(
        mockReservations
      );

      const result = await getReservations(organizationId);

      expect(result).toHaveLength(2);
      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    });

    it("should filter reservations by tripId", async () => {
      const mockReservations = [
        {
          ...mockReservationWithClient,
          trip: mockTrip,
          client: mockClient,
          temporaryClient: null,
        },
      ];

      (prismaMock.reservation.findMany as jest.Mock).mockResolvedValue(
        mockReservations
      );

      const result = await getReservations(organizationId, {
        tripId: mockTrip.id,
      });

      expect(result).toHaveLength(1);
      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
          tripId: mockTrip.id,
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    });

    it("should filter reservations by status", async () => {
      const quoteReservations = [
        { ...mockReservationWithClient, status: "QUOTE" as const },
      ];

      (prismaMock.reservation.findMany as jest.Mock).mockResolvedValue(
        quoteReservations
      );

      const result = await getReservations(organizationId, {
        status: "QUOTE",
      });

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe("QUOTE");
      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
          status: "QUOTE",
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    });

    it("should filter reservations by clientId", async () => {
      const clientReservations = [mockReservationWithClient];

      (prismaMock.reservation.findMany as jest.Mock).mockResolvedValue(
        clientReservations
      );

      const result = await getReservations(organizationId, {
        clientId: "client-123",
      });

      expect(result).toHaveLength(1);
      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
          clientId: "client-123",
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    });

    it("should return empty array when no reservations exist", async () => {
      (prismaMock.reservation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await getReservations(organizationId);

      expect(result).toEqual([]);
    });
  });
});
