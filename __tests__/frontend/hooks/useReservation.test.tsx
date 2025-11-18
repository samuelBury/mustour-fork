import { renderHook, act, waitFor } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { SWRConfig } from "swr";
import { useReservation } from "@/hooks/useReservation";
import { createReservation } from "@/actions/createReservation";
import { updateReservation } from "@/actions/updateReservation";
import { loadHotelSelections } from "@/actions/reservationActions";
import { toast } from "@/components/ui/use-toast";
import {
  mockExtendedReservation,
  mockExtendedReservationWithTempClient,
  mockTrip,
  mockClient,
} from "@/__mocks__/reservation.fixtures";

// Mocks
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

jest.mock("@/actions/createReservation");
jest.mock("@/actions/updateReservation");
jest.mock("@/actions/reservationActions");

jest.mock("@/components/ui/use-toast", () => ({
  toast: jest.fn(),
}));

describe("useReservation Hook", () => {
  const mockPush = jest.fn();
  const mockRouter = {
    push: mockPush,
  };

  // SWR wrapper to isolate cache between tests
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {children}
    </SWRConfig>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    // Mock loadHotelSelections to return empty array by default for all tests
    (loadHotelSelections as jest.Mock).mockResolvedValue({
      success: true,
      data: [],
    });
  });

  describe("Initialization", () => {
    it("should initialize with empty values for new reservation", () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      expect(result.current.isNewReservation).toBe(true);
      expect(result.current.errors).toEqual({});
      expect(result.current.selectedTrip).toBeUndefined();
    });

    it("should initialize with client data when reservation has existing client", () => {
      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservation,
          }),
        { wrapper }
      );

      expect(result.current.isNewReservation).toBe(false);

      // Vérifier que les données du client sont chargées
      const formValues = result.current.watch();
      expect(formValues.firstName).toBe(mockClient.firstName);
      expect(formValues.lastName).toBe(mockClient.lastName);
      expect(formValues.email).toBe(mockClient.email);
      expect(formValues.phone).toBe(mockClient.phone);
      expect(formValues.civility).toBe(mockClient.civility);
    });

    it("should initialize with temporary client data", () => {
      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservationWithTempClient,
          }),
        { wrapper }
      );

      const formValues = result.current.watch();
      expect(formValues.firstName).toBe(
        mockExtendedReservationWithTempClient.temporaryClient.firstName
      );
      expect(formValues.lastName).toBe(
        mockExtendedReservationWithTempClient.temporaryClient.lastName
      );
      expect(formValues.email).toBe(
        mockExtendedReservationWithTempClient.temporaryClient.email
      );
    });

    it("should initialize with trip data", () => {
      const { result } = renderHook(
        () =>
          useReservation({
            initialTrip: mockTrip,
          }),
        { wrapper }
      );

      expect(result.current.selectedTrip).toEqual(mockTrip);
    });
  });

  describe("Form Submission", () => {
    it("should create new reservation successfully", async () => {
      (createReservation as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: "new-reservation-id" },
      });

      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Set form values
      await act(async () => {
        result.current.setValue("firstName", "John");
        result.current.setValue("lastName", "Doe");
        result.current.setValue("email", "john@example.com");
        result.current.setValue("phone", "+33612345678");
      });

      // Submit reservation
      await act(async () => {
        await result.current.submitReservation("trip-123");
      });

      expect(createReservation).toHaveBeenCalledWith({
        tripId: "trip-123",
        temporaryClient: {
          firstName: "John",
          lastName: "Doe",
          email: "john@example.com",
          phone: "+33612345678",
        },
        flightSearchData: undefined,
        hotelSearchData: undefined,
        hotelSelections: [],
        passengerData: {
          adults: 1,
          childrens: 0,
          childrenAges: [],
          babies: 0,
          babiesAges: [],
        },
        status: "REQUEST",
      });

      expect(toast).toHaveBeenCalledWith({
        title: "Réservation créée!",
        description: "La réservation a été créée avec succès",
      });

      expect(mockPush).toHaveBeenCalledWith(
        "/dashboard/reservation/new-reservation-id"
      );
    });

    it("should update existing reservation successfully", async () => {
      (updateReservation as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: mockExtendedReservation.id },
      });

      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservation,
          }),
        { wrapper }
      );

      // Update form values
      act(() => {
        result.current.setValue("firstName", "Updated");
        result.current.setValue("email", "updated@example.com");
      });

      // Submit reservation
      await act(async () => {
        await result.current.submitReservation(mockExtendedReservation.tripId);
      });

      expect(updateReservation).toHaveBeenCalledWith(
        mockExtendedReservation.id,
        expect.objectContaining({
          tripId: mockExtendedReservation.tripId,
          temporaryClient: expect.objectContaining({
            firstName: "Updated",
            email: "updated@example.com",
          }),
        })
      );

      expect(toast).toHaveBeenCalledWith({
        title: "Réservation mise à jour!",
        description: "La réservation a été mise à jour avec succès",
      });
    });

    it("should show error when tripId is missing", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Set valid form values first
      await act(async () => {
        result.current.setValue("firstName", "John");
        result.current.setValue("lastName", "Doe");
        result.current.setValue("email", "john@example.com");
        result.current.setValue("phone", "+33612345678");
      });

      await act(async () => {
        await result.current.submitReservation("");
      });

      expect(toast).toHaveBeenCalledWith({
        title: "Erreur",
        description: "Veuillez sélectionner un voyage",
        variant: "destructive",
      });

      expect(createReservation).not.toHaveBeenCalled();
    });

    it("should handle API errors gracefully", async () => {
      (createReservation as jest.Mock).mockResolvedValue({
        success: false,
        error: "Une erreur est survenue",
      });

      const { result } = renderHook(() => useReservation({}), { wrapper });

      act(() => {
        result.current.setValue("firstName", "John");
        result.current.setValue("lastName", "Doe");
        result.current.setValue("email", "john@example.com");
        result.current.setValue("phone", "+33612345678");
      });

      await act(async () => {
        await result.current.submitReservation("trip-123");
      });

      expect(toast).toHaveBeenCalledWith({
        title: "Erreur",
        description: "Une erreur est survenue",
        variant: "destructive",
      });

      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe("Form Validation", () => {
    it("should validate required fields", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Try to submit with empty fields
      await act(async () => {
        await result.current.submitReservation("trip-123");
      });

      // Check for validation errors - at least firstName should have an error
      expect(result.current.errors.firstName).toBeDefined();
    });

    it("should validate email format", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      act(() => {
        result.current.setValue("email", "invalid-email");
      });

      await act(async () => {
        await result.current.submitReservation("trip-123");
      });

      expect(result.current.errors.email).toBeDefined();
    });
  });

  describe("Form Reset", () => {
    it("should reset form to initial values", () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Set some values
      act(() => {
        result.current.setValue("firstName", "John");
        result.current.setValue("lastName", "Doe");
      });

      // Reset form
      act(() => {
        result.current.reset();
      });

      const formValues = result.current.watch();
      expect(formValues.firstName).toBe("");
      expect(formValues.lastName).toBe("");
    });
  });

  describe("Hotel Selections Management", () => {
    const mockHotelSelection = {
      hotelId: "hotel-123",
      hotelName: "Grand Hotel",
      checkInDate: "2025-01-15",
      checkOutDate: "2025-01-20",
      rooms: [
        {
          roomType: "Double",
          adults: 2,
          children: 0,
          childrenAges: [],
        },
      ],
      totalPrice: 500,
      pricePerNight: 100,
    };

    it("should add hotel selection", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Add a hotel selection
      act(() => {
        result.current.handleAddHotelSelection(mockHotelSelection);
      });

      // Wait for SWR to update
      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(1);
      });

      expect(result.current.hotelSelections[0]).toMatchObject(
        mockHotelSelection
      );
      expect(result.current.hotelSelections[0].selectionId).toBeDefined();
    });

    it("should add multiple hotel selections", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      const secondHotelSelection = {
        ...mockHotelSelection,
        hotelId: "hotel-456",
        hotelName: "Beach Resort",
      };

      // Add multiple hotel selections
      act(() => {
        result.current.handleAddHotelSelection(mockHotelSelection);
      });

      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(1);
      });

      act(() => {
        result.current.handleAddHotelSelection(secondHotelSelection);
      });

      // Wait for SWR to update with both selections
      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(2);
      });

      expect(result.current.hotelSelections[0].hotelId).toBe("hotel-123");
      expect(result.current.hotelSelections[1].hotelId).toBe("hotel-456");
    });

    it("should remove hotel selection", async () => {
      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Add two hotel selections
      act(() => {
        result.current.handleAddHotelSelection(mockHotelSelection);
      });

      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(1);
      });

      act(() => {
        result.current.handleAddHotelSelection({
          ...mockHotelSelection,
          hotelId: "hotel-456",
        });
      });

      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(2);
      });

      // Get the selectionId of the first selection
      const firstSelectionId = result.current.hotelSelections[0].selectionId;

      // Remove the first selection
      act(() => {
        result.current.handleRemoveHotelSelection(firstSelectionId);
      });

      // Wait for SWR to update after removal
      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(1);
      });

      expect(result.current.hotelSelections[0].hotelId).toBe("hotel-456");
    });

    it("should submit reservation with hotel selections", async () => {
      (createReservation as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: "new-reservation-id" },
      });

      const { result } = renderHook(() => useReservation({}), { wrapper });

      // Set form values
      await act(async () => {
        result.current.setValue("firstName", "John");
        result.current.setValue("lastName", "Doe");
        result.current.setValue("email", "john@example.com");
        result.current.setValue("phone", "+33612345678");
      });

      // Add hotel selection
      act(() => {
        result.current.handleAddHotelSelection(mockHotelSelection);
      });

      // Wait for SWR to update before submitting
      await waitFor(() => {
        expect(result.current.hotelSelections).toHaveLength(1);
      });

      // Submit reservation
      await act(async () => {
        await result.current.submitReservation("trip-123");
      });

      // Verify hotelSelections were included in the submission
      expect(createReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          tripId: "trip-123",
          hotelSelections: expect.arrayContaining([
            expect.objectContaining({
              hotelId: "hotel-123",
              hotelName: "Grand Hotel",
              selectionId: expect.any(String),
            }),
          ]),
        })
      );
    });

    it("should load existing hotel selections on initialization", async () => {
      const existingSelections = [
        {
          selectionId: "selection-1",
          hotelId: "hotel-789",
          hotelName: "Existing Hotel",
          checkInDate: "2025-02-01",
          checkOutDate: "2025-02-05",
          rooms: [
            {
              roomType: "Suite",
              adults: 2,
              children: 1,
              childrenAges: [5],
            },
          ],
          totalPrice: 800,
          pricePerNight: 200,
        },
      ];

      (loadHotelSelections as jest.Mock).mockResolvedValue({
        success: true,
        data: existingSelections,
      });

      // Render hook with existing reservation
      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservation,
          }),
        { wrapper }
      );

      // Wait for SWR to load the data
      await waitFor(() => {
        expect(result.current.hotelSelections).toEqual(existingSelections);
      });

      // Verify loadHotelSelections was called with the reservation ID
      expect(loadHotelSelections).toHaveBeenCalledWith(
        mockExtendedReservation.id
      );
    });

    it("should handle empty hotel selections array on load", async () => {
      (loadHotelSelections as jest.Mock).mockResolvedValue({
        success: true,
        data: [],
      });

      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservation,
          }),
        { wrapper }
      );

      // Wait for SWR to complete loading
      await waitFor(() => {
        expect(result.current.isLoadingHotelSelections).toBe(false);
      });

      expect(result.current.hotelSelections).toEqual([]);
    });

    it("should handle failed hotel selections load gracefully", async () => {
      (loadHotelSelections as jest.Mock).mockResolvedValue({
        success: false,
        error: "Failed to load selections",
      });

      const { result } = renderHook(
        () =>
          useReservation({
            initialData: mockExtendedReservation,
          }),
        { wrapper }
      );

      // Wait for SWR to complete loading
      await waitFor(() => {
        expect(result.current.isLoadingHotelSelections).toBe(false);
      });

      // Should remain empty when load fails
      expect(result.current.hotelSelections).toEqual([]);
    });
  });
});
