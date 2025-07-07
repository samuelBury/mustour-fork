import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import UnifiedRoomPricingForm from "../UnifiedRoomPricingForm";
import {
  RoomPricingMode,
  AgeTypeFormData,
  RoomPricingFormData,
} from "@/types/hostingPricing";

// Mock react-hook-form's useForm and Controller
jest.mock("react-hook-form", () => ({
  useForm: jest.fn(),
  Controller: ({ render }: any) =>
    render({ field: { onChange: jest.fn(), value: "" } }),
}));

// Mock our custom hook for room pricing
jest.mock("@/hooks/hosting/useRoomPricing", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    actions: {
      addAgeType: jest.fn(),
      removeAgeType: jest.fn(),
      updateAgeTypePrice: jest.fn(),
    },
    getRoomPricing: jest.fn(),
    getOrganizedAgeTypes: jest.fn(() => ({
      adultTypes: [],
      regularTypes: [],
      outsideParentRoomTypes: [],
    })),
  })),
}));

// Mock the RoomPricingDisplay component to expose its props as test IDs
jest.mock("@/components/Hosting/pricing/RoomPricingDisplay", () => ({
  __esModule: true,
  default: ({ roomPricing, ageTypes, isBulk, control }: any) => (
    <div data-testid="room-pricing-display">
      <div data-testid="room-id">{roomPricing.roomId}</div>
      <div data-testid="is-bulk">{isBulk ? "bulk" : "single"}</div>
      <div data-testid="age-types-count">{ageTypes.length}</div>
      {control && <div data-testid="control-exists">Control exists</div>}
    </div>
  ),
}));

describe("UnifiedRoomPricingForm", () => {
  // Silence console.error to keep test output clean
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = jest.fn();
  });
  afterAll(() => {
    console.error = originalConsoleError;
  });

  // Common mocks and props for all tests
  const mockOnSubmit = jest.fn();
  const mockGetAgeTypeLabel = jest.fn(() => `Age Type`);
  const mockOrganizeAgeTypes = jest.fn(() => ({
    adultTypes: [],
    regularTypes: [],
    outsideParentRoomTypes: [],
  }));

  const defaultAgeTypes: AgeTypeFormData[] = [
    {
      id: "age-1",
      label: "Adulte",
      minAge: 18,
      maxAge: 99,
      isActive: true,
      baseType: "adult",
    },
    {
      id: "age-2",
      label: "Enfant",
      minAge: 2,
      maxAge: 17,
      isActive: true,
      baseType: "child",
      outsideParentRoom: false,
    },
  ];

  const defaultInitialData: RoomPricingFormData = {
    hostingId: "hosting-1",
    pricingType: "SALE",
    roomsPricing: [
      {
        roomId: "room-1",
        ageTypePrices: [
          { ageTypeId: "age-1", price: 100, position: 1 },
          { ageTypeId: "age-2", price: 50, position: 2 },
        ],
        basePrice: 100,
        minimumPrice: 80,
      },
    ],
  };

  const defaultMode: RoomPricingMode = {
    type: "single",
    roomIds: ["room-1"],
  };

  // Reference to the form instance for imperatively submitting
  const formRef = React.createRef<{ submit: () => void }>();

  // Mock implementation returned by useForm
  const mockFormMethods = {
    control: {},
    handleSubmit: jest.fn((fn) => () => fn(defaultInitialData)),
    setValue: jest.fn(),
    getValues: jest.fn(() => defaultInitialData),
    watch: jest.fn(() => defaultInitialData.roomsPricing),
    formState: { errors: {} },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useForm as jest.Mock).mockReturnValue(mockFormMethods);
  });

  it("should render the form with room pricing display", () => {
    // Render with a single selected room
    render(
      <UnifiedRoomPricingForm
        mode={defaultMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // The mocked RoomPricingDisplay should appear with correct props
    expect(screen.getByTestId("room-pricing-display")).toBeInTheDocument();
    expect(screen.getByTestId("room-id")).toHaveTextContent("room-1");
    expect(screen.getByTestId("age-types-count")).toHaveTextContent("2");
    expect(screen.getByTestId("control-exists")).toBeInTheDocument();
  });

  it("should display empty state when no room is selected", () => {
    // Render with no rooms selected
    const emptyMode: RoomPricingMode = {
      type: "single",
      roomIds: [],
    };

    render(
      <UnifiedRoomPricingForm
        mode={emptyMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // Should show the French empty-state message
    expect(
      screen.getByText("Aucune chambre sélectionnée pour la tarification")
    ).toBeInTheDocument();
  });

  it("should handle bulk mode correctly", () => {
    // Render in bulk mode with multiple room IDs
    const bulkMode: RoomPricingMode = {
      type: "bulk",
      roomIds: ["room-1", "room-2"],
    };

    render(
      <UnifiedRoomPricingForm
        mode={bulkMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // The mocked display should flag bulk mode
    expect(screen.getByTestId("is-bulk")).toHaveTextContent("bulk");
  });

  it("should handle form submission", async () => {
    // Render and then imperatively submit via formRef
    render(
      <UnifiedRoomPricingForm
        mode={defaultMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    formRef.current?.submit();

    // Wait for the handleSubmit mock and onSubmit callback to fire
    await waitFor(() => {
      expect(mockFormMethods.handleSubmit).toHaveBeenCalled();
      expect(mockOnSubmit).toHaveBeenCalledWith(defaultInitialData);
    });
  });

  it("should watch for room pricing changes", () => {
    // Render and verify that watch() is called on "roomsPricing"
    render(
      <UnifiedRoomPricingForm
        mode={defaultMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    expect(mockFormMethods.watch).toHaveBeenCalledWith("roomsPricing");
  });

  it("should handle missing room in watched data", () => {
    // Simulate useForm.watch returning an empty array
    const emptyWatchMethods = {
      ...mockFormMethods,
      watch: jest.fn(() => []),
    };
    (useForm as jest.Mock).mockReturnValue(emptyWatchMethods);

    render(
      <UnifiedRoomPricingForm
        mode={defaultMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // Should show the French empty-state message
    expect(
      screen.getByText("Aucune chambre sélectionnée pour la tarification")
    ).toBeInTheDocument();
  });

  it("should handle null control gracefully", () => {
    // Simulate useForm returning null for control
    const nullControlMethods = {
      ...mockFormMethods,
      control: null,
    };
    (useForm as jest.Mock).mockReturnValue(nullControlMethods);

    render(
      <UnifiedRoomPricingForm
        mode={defaultMode}
        ageTypes={defaultAgeTypes}
        initialData={defaultInitialData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // Should show the French empty-state message when control is missing
    expect(
      screen.getByText("Aucune chambre sélectionnée pour la tarification")
    ).toBeInTheDocument();
  });

  it("should correctly identify the display room from multiple rooms", () => {
    // Prepare multiple rooms but select only one in mode
    const multiRoomData: RoomPricingFormData = {
      hostingId: "hosting-1",
      pricingType: "SALE",
      roomsPricing: [
        {
          roomId: "room-1",
          ageTypePrices: [{ ageTypeId: "age-1", price: 50, position: 1 }],
          basePrice: 50,
          minimumPrice: 40,
        },
        {
          roomId: "room-2",
          ageTypePrices: [{ ageTypeId: "age-1", price: 150, position: 1 }],
          basePrice: 150,
          minimumPrice: 120,
        },
      ],
    };
    const multiRoomMode: RoomPricingMode = {
      type: "single",
      roomIds: ["room-2"],
    };

    // Make watch() return both rooms, and getValues() return the multi-room data
    const multiRoomMethods = {
      ...mockFormMethods,
      watch: jest.fn(() => multiRoomData.roomsPricing),
      getValues: jest.fn(() => multiRoomData),
    };
    (useForm as jest.Mock).mockReturnValue(multiRoomMethods);

    render(
      <UnifiedRoomPricingForm
        mode={multiRoomMode}
        ageTypes={defaultAgeTypes}
        initialData={multiRoomData}
        onSubmit={mockOnSubmit}
        getAgeTypeLabel={mockGetAgeTypeLabel}
        organizeAgeTypes={mockOrganizeAgeTypes}
        formRef={formRef}
      />
    );

    // Should render the display for room-2
    expect(screen.getByTestId("room-id")).toHaveTextContent("room-2");
  });
});
