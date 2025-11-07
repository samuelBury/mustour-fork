import { createReservation } from "@/actions/createReservation";
import { reservationService } from "@/services/reservation/reservation.service";
import { validateSession } from "@/lib/lucia";
import {
  mockReservationFormData,
  mockReservationWithTempClient,
  mockTrip,
  mockTemporaryClient,
} from "@/__mocks__/reservation.fixtures";

jest.mock("@/services/reservation/reservation.service");
jest.mock("@/lib/lucia");

describe("createReservation Action", () => {
  const mockSession = {
    user: {
      id: "user-123",
      organizationId: "org-123",
      email: "test@example.com",
      role: "USER" as const,
      name: "Test User",
    },
    session: {
      id: "session-123",
      userId: "user-123",
      expiresAt: new Date(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should successfully create a reservation with temporary client", async () => {
    const mockCreatedReservation = {
      ...mockReservationWithTempClient,
      trip: mockTrip,
      temporaryClient: mockTemporaryClient,
      client: null,
    };

    (validateSession as jest.Mock).mockResolvedValue(mockSession);
    (reservationService.createReservation as jest.Mock).mockResolvedValue(
      mockCreatedReservation
    );

    const result = await createReservation(mockReservationFormData);

    expect(result).toEqual({
      success: true,
      data: mockCreatedReservation,
    });

    expect(reservationService.createReservation).toHaveBeenCalledWith({
      tripId: mockReservationFormData.tripId,
      organizationId: mockSession.user.organizationId,
      temporaryClient: {
        firstName: mockReservationFormData.temporaryClient.firstName,
        lastName: mockReservationFormData.temporaryClient.lastName,
        email: mockReservationFormData.temporaryClient.email,
        phone: mockReservationFormData.temporaryClient.phone,
      },
      flightSearchData: undefined,
      hotelSearchData: undefined,
    });
  });

  it("should return error when user is not authenticated", async () => {
    (validateSession as jest.Mock).mockResolvedValue({
      user: null,
      session: null,
    });

    const result = await createReservation(mockReservationFormData);

    expect(result).toEqual({
      success: false,
      error: "Non autorisé",
    });

    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });

  it("should return error when neither client nor temporary client provided", async () => {
    (validateSession as jest.Mock).mockResolvedValue(mockSession);

    const invalidData = {
      tripId: mockReservationFormData.tripId,
      // No clientId or temporaryClient
    };

    const result = await createReservation(invalidData);

    expect(result).toEqual({
      success: false,
      error: "Erreur lors de la création de la réservation",
    });

    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });

  it("should handle database errors gracefully", async () => {
    (validateSession as jest.Mock).mockResolvedValue(mockSession);
    (reservationService.createReservation as jest.Mock).mockRejectedValue(
      new Error("Database connection error")
    );

    const result = await createReservation(mockReservationFormData);

    expect(result).toEqual({
      success: false,
      error: "Erreur lors de la création de la réservation",
    });
  });

  it("should create reservation with existing client", async () => {
    const dataWithClient = {
      tripId: mockReservationFormData.tripId,
      clientId: "client-123",
      temporaryClient: {
        firstName: "temp", // Provide a valid temporaryClient to pass Zod validation
        lastName: "",
        email: "",
        phone: "",
      },
    };

    const mockCreatedReservation = {
      ...mockReservationWithTempClient,
      clientId: "client-123",
      temporaryClientId: null,
    };

    (validateSession as jest.Mock).mockResolvedValue(mockSession);
    (reservationService.createReservation as jest.Mock).mockResolvedValue(
      mockCreatedReservation
    );

    const result = await createReservation(dataWithClient);

    expect(result).toEqual({
      success: true,
      data: mockCreatedReservation,
    });

    expect(reservationService.createReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        tripId: dataWithClient.tripId,
        organizationId: mockSession.user.organizationId,
        clientId: dataWithClient.clientId,
        flightSearchData: undefined,
        hotelSearchData: undefined,
      })
    );
  });

  it("should create reservation with flight and hotel search data", async () => {
    const flightSearchData = {
      departure: "Paris",
      arrival: "London",
      return: "London",
      returnArrival: "Paris",
      tripType: "ALLER_RETOUR" as const,
      adults: 2,
      childrens: 1,
      childrenAges: [10],
      babies: 0,
      babiesAges: [],
      departureDate: "2024-07-01",
      returnDate: "2024-07-15",
    };

    const hotelSearchData = {
      hotelName: "Hotel Test",
      rating: 4,
      city: "Paris",
      country: "France",
      checkInDate: "2024-07-01",
      checkOutDate: "2024-07-15",
      rooms: [
        {
          roomType: "2-Standard",
          adults: 2,
          childrens: 1,
          childrenAges: [10],
          babies: 0,
          babiesAges: [],
        },
      ],
    };

    const dataWithSearchData = {
      ...mockReservationFormData,
      flightSearchData,
      hotelSearchData,
    };

    const mockCreatedReservation = {
      ...mockReservationWithTempClient,
      trip: mockTrip,
      temporaryClient: mockTemporaryClient,
      client: null,
    };

    (validateSession as jest.Mock).mockResolvedValue(mockSession);
    (reservationService.createReservation as jest.Mock).mockResolvedValue(
      mockCreatedReservation
    );

    const result = await createReservation(dataWithSearchData);

    expect(result).toEqual({
      success: true,
      data: mockCreatedReservation,
    });

    expect(reservationService.createReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        tripId: dataWithSearchData.tripId,
        organizationId: mockSession.user.organizationId,
        flightSearchData,
        hotelSearchData,
      })
    );
  });

  it("should validate form data with zod schema", async () => {
    (validateSession as jest.Mock).mockResolvedValue(mockSession);

    const invalidData = {
      tripId: "trip-123",
      temporaryClient: {
        firstName: "", // Empty firstName should fail validation
        lastName: "Test",
        email: "invalid-email", // Invalid email format
        phone: "+33600000000",
      },
    };

    const result = await createReservation(invalidData as any);

    // The action should catch the Zod validation error
    expect(result).toEqual({
      success: false,
      error: "Erreur lors de la création de la réservation",
    });

    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });

  it("should handle missing organizationId", async () => {
    (validateSession as jest.Mock).mockResolvedValue({
      user: {
        id: "user-123",
        email: "test@example.com",
        // Missing organizationId
      },
      session: {
        id: "session-123",
        userId: "user-123",
        expiresAt: new Date(),
      },
    });

    const result = await createReservation(mockReservationFormData);

    expect(result).toEqual({
      success: false,
      error: "Non autorisé",
    });

    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });
});
