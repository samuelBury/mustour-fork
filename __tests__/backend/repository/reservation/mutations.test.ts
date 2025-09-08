import { db } from "@/lib/database/db";
import {
  createReservation,
  updateReservation,
  deleteReservation,
  updateReservationStatus,
} from "@/repository/reservation/mutations";
import {
  mockReservationWithClient,
  mockReservationWithTempClient,
  mockReservationFormData,
  mockTemporaryClient,
} from "@/__mocks__/reservation.fixtures";
import { Prisma } from "@prisma/client";

jest.mock("@/lib/database/db");
const prismaMock = db as jest.Mocked<typeof db>;

describe("Reservation Repository - Mutations", () => {
  const organizationId = "org-123";

  describe("createReservation", () => {
    it("should create a reservation with temporary client", async () => {
      const newReservation = {
        ...mockReservationWithTempClient,
        temporaryClient: mockTemporaryClient,
      };

      (prismaMock.reservation.create as jest.Mock).mockResolvedValue(newReservation);

      const data: Prisma.ReservationCreateInput = {
        trip: { connect: { id: mockReservationFormData.tripId } },
        organization: { connect: { id: organizationId } },
        status: "REQUEST",
        bookingDate: new Date(),
        currency: "EUR",
        temporaryClient: {
          create: mockReservationFormData.temporaryClient,
        },
      };

      const result = await createReservation(data);

      expect(result).toEqual(newReservation);
      expect(prismaMock.reservation.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          trip: { connect: { id: mockReservationFormData.tripId } },
          organization: { connect: { id: organizationId } },
          status: "REQUEST",
          bookingDate: expect.any(Date),
          currency: "EUR",
          temporaryClient: {
            create: mockReservationFormData.temporaryClient,
          },
        }),
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
      });
    });

    it("should create a reservation with existing client", async () => {
      const newReservation = {
        ...mockReservationWithClient,
      };

      (prismaMock.reservation.create as jest.Mock).mockResolvedValue(newReservation);

      const data: Prisma.ReservationCreateInput = {
        trip: { connect: { id: mockReservationFormData.tripId } },
        organization: { connect: { id: organizationId } },
        status: "REQUEST",
        bookingDate: new Date(),
        currency: "EUR",
        client: { connect: { id: "client-123" } },
      };

      const result = await createReservation(data);

      expect(result).toEqual(newReservation);
      expect(prismaMock.reservation.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          trip: { connect: { id: mockReservationFormData.tripId } },
          organization: { connect: { id: organizationId } },
          status: "REQUEST",
          bookingDate: expect.any(Date),
          currency: "EUR",
          client: { connect: { id: "client-123" } },
        }),
        include: expect.any(Object),
      });
    });

    it("should handle database errors", async () => {
      const data: Prisma.ReservationCreateInput = {
        trip: { connect: { id: mockReservationFormData.tripId } },
        organization: { connect: { id: organizationId } },
        status: "REQUEST",
        bookingDate: new Date(),
        currency: "EUR",
      };

      (prismaMock.reservation.create as jest.Mock).mockRejectedValue(new Error("Database error"));

      await expect(createReservation(data)).rejects.toThrow("Database error");
    });
  });

  describe("updateReservation", () => {
    it("should update reservation basic info", async () => {
      const updatedReservation = {
        ...mockReservationWithClient,
        status: "QUOTE" as const,
      };

      (prismaMock.reservation.update as jest.Mock).mockResolvedValue(updatedReservation);

      const result = await updateReservation(
        mockReservationWithClient.id,
        organizationId,
        {
          status: "QUOTE",
        }
      );

      expect(result).toEqual(updatedReservation);
      expect(prismaMock.reservation.update).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithClient.id,
          organizationId,
        },
        data: {
          status: "QUOTE",
        },
        include: expect.any(Object),
      });
    });

    it("should update reservation with new temporary client", async () => {
      const newTempClientData = {
        firstName: "Updated",
        lastName: "Client",
        email: "updated@example.com",
        phone: "+33600000001",
      };

      (prismaMock.reservation.update as jest.Mock).mockResolvedValue(mockReservationWithTempClient);

      const result = await updateReservation(
        mockReservationWithTempClient.id,
        organizationId,
        {
          temporaryClient: {
            upsert: {
              create: newTempClientData,
              update: newTempClientData,
            },
          },
        }
      );

      expect(prismaMock.reservation.update).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithTempClient.id,
          organizationId,
        },
        data: {
          temporaryClient: {
            upsert: {
              create: newTempClientData,
              update: newTempClientData,
            },
          },
        },
        include: expect.any(Object),
      });
    });

    it("should switch from temporary client to existing client", async () => {
      (prismaMock.reservation.update as jest.Mock).mockResolvedValue(mockReservationWithClient);

      const result = await updateReservation(
        mockReservationWithTempClient.id,
        organizationId,
        {
          client: { connect: { id: "client-123" } },
          temporaryClient: { disconnect: true },
        }
      );

      expect(prismaMock.reservation.update).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithTempClient.id,
          organizationId,
        },
        data: {
          client: { connect: { id: "client-123" } },
          temporaryClient: { disconnect: true },
        },
        include: expect.any(Object),
      });
    });
  });

  describe("updateReservationStatus", () => {
    it("should update reservation status to QUOTE", async () => {
      const updatedReservation = {
        ...mockReservationWithClient,
        status: "QUOTE" as const,
      };

      (prismaMock.reservation.update as jest.Mock).mockResolvedValue(updatedReservation);

      const result = await updateReservationStatus(
        mockReservationWithClient.id,
        "QUOTE",
        organizationId
      );

      expect(result).toEqual(updatedReservation);
      expect(prismaMock.reservation.update).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithClient.id,
          organizationId,
        },
        data: {
          status: "QUOTE",
        },
        include: {
          trip: true,
          client: true,
          temporaryClient: true,
        },
      });
    });

    it("should update reservation status to BILLING", async () => {
      const billingReservation = {
        ...mockReservationWithClient,
        status: "BILLING" as const,
      };

      (prismaMock.reservation.update as jest.Mock).mockResolvedValue(billingReservation);

      const result = await updateReservationStatus(
        mockReservationWithClient.id,
        "BILLING",
        organizationId
      );

      expect(result.status).toBe("BILLING");
    });
  });

  describe("deleteReservation", () => {
    it("should delete a reservation", async () => {
      (prismaMock.reservation.delete as jest.Mock).mockResolvedValue(mockReservationWithClient);

      const result = await deleteReservation(
        mockReservationWithClient.id,
        organizationId
      );

      expect(result).toEqual(mockReservationWithClient);
      expect(prismaMock.reservation.delete).toHaveBeenCalledWith({
        where: {
          id: mockReservationWithClient.id,
          organizationId,
        },
      });
    });

    it("should handle deletion of non-existent reservation", async () => {
      const error = new Error("Record not found");
      (prismaMock.reservation.delete as jest.Mock).mockRejectedValue(error);

      await expect(
        deleteReservation("non-existent", organizationId)
      ).rejects.toThrow("Record not found");
    });
  });
});