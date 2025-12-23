import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import HotelSearchForm from "../index";
import { PassengerInfo } from "../types";
import { useHotelSearchForm } from "../useHotelSearchForm";

// Mock uniquement les dépendances externes
jest.mock("@/components/Hosting/RoomDetails/RoomDetailsService", () => ({
  roomTypeOptions: {
    roomTypes: [
      { label: "Sélectionnez un type de chambre", value: "" },
      { label: "Chambre", value: "room" },
      { label: "Suite", value: "suite" },
    ],
    viewOptions: [
      { label: "Sélectionnez une vue", value: "" },
      { label: "Mer", value: "mer" },
      { label: "Jardin", value: "jardin" },
    ],
    equipmentOptions: [
      { label: "WiFi", value: "wifi" },
      { label: "Climatisation", value: "ac" },
      { label: "TV", value: "tv" },
    ],
  },
}));

jest.mock("@/components/Hosting/OptionsIcon", () => ({
  __esModule: true,
  default: ({ value }: any) => (
    <span data-testid={`icon-${value}`}>{value}</span>
  ),
}));

jest.mock("@/app/constants/hosting", () => ({
  starsOptions: [
    { label: "1 étoile", value: "1" },
    { label: "2 étoiles", value: "2" },
    { label: "3 étoiles", value: "3" },
    { label: "4 étoiles", value: "4" },
    { label: "5 étoiles", value: "5" },
  ],
}));

// Mock du hook uniquement
jest.mock("../useHotelSearchForm", () => ({
  useHotelSearchForm: jest.fn(),
}));

// Mock des données
const mockPassengers: PassengerInfo[] = [
  { type: "adult", index: 0, label: "Adulte 1" },
  { type: "adult", index: 1, label: "Adulte 2" },
  { type: "child", index: 0, label: "Enfant 1" },
];

const createMockHookReturn = (overrides = {}) => ({
  checkInDate: "",
  setCheckInDate: jest.fn(),
  checkOutDate: "",
  setCheckOutDate: jest.fn(),
  location: "",
  setLocation: jest.fn(),
  stars: null,
  setStars: jest.fn(),
  rooms: [
    {
      id: "1",
      index: 0,
      filter: { roomType: "", view: "", options: [] },
      assignedPassengerIds: [],
    },
  ],
  roomCount: 1,
  handleRoomCountChange: jest.fn(),
  selectedRoomIndices: [0],
  toggleRoomSelection: jest.fn(),
  selectAllRooms: jest.fn(),
  deselectAllRooms: jest.fn(),
  currentFilter: { roomType: "", view: "", options: [] },
  updateCurrentFilter: jest.fn(),
  updateOptions: jest.fn(),
  applyFilterToSelectedRooms: jest.fn(),
  selectedPassengerIds: [],
  togglePassengerSelection: jest.fn(),
  assignPassengersToRoom: jest.fn(),
  removePassengerFromRoom: jest.fn(),
  isPassengerAssigned: jest.fn(() => false),
  isPassengerSelected: jest.fn(() => false),
  getPassengerRoomIndex: jest.fn(() => null),
  unassignedPassengers: [],
  formState: {
    checkInDate: "",
    checkOutDate: "",
    location: "",
    stars: null,
    rooms: [],
    selectedRoomIndices: [],
  },
  ...overrides,
});

describe("HotelSearchForm", () => {
  beforeEach(() => {
    (useHotelSearchForm as jest.Mock).mockReturnValue(createMockHookReturn());
  });

  describe("Formulaire complet", () => {
    it("devrait permettre de remplir tout le formulaire", () => {
      const setCheckInDate = jest.fn();
      const setCheckOutDate = jest.fn();
      const setLocation = jest.fn();
      const setStars = jest.fn();
      const handleRoomCountChange = jest.fn();
      const toggleRoomSelection = jest.fn();
      const applyFilterToSelectedRooms = jest.fn();
      const togglePassengerSelection = jest.fn();
      const assignPassengersToRoom = jest.fn();

      (useHotelSearchForm as jest.Mock).mockReturnValue(
        createMockHookReturn({
          setCheckInDate,
          setCheckOutDate,
          setLocation,
          setStars,
          handleRoomCountChange,
          toggleRoomSelection,
          applyFilterToSelectedRooms,
          togglePassengerSelection,
          assignPassengersToRoom,
          roomCount: 2,
          rooms: [
            {
              id: "1",
              index: 0,
              filter: { roomType: "", view: "", options: [] },
              assignedPassengerIds: [],
            },
            {
              id: "2",
              index: 1,
              filter: { roomType: "", view: "", options: [] },
              assignedPassengerIds: [],
            },
          ],
          selectedRoomIndices: [0],
          selectedPassengerIds: ["adult-0"],
        })
      );

      render(<HotelSearchForm passengers={mockPassengers} />);

      // 1. Remplir les dates
      const checkInInput = screen.getByTestId("check-in-date");
      const checkOutInput = screen.getByTestId("check-out-date");
      fireEvent.change(checkInInput, { target: { value: "2025-01-01" } });
      fireEvent.change(checkOutInput, { target: { value: "2025-01-10" } });
      expect(setCheckInDate).toHaveBeenCalledWith("2025-01-01");
      expect(setCheckOutDate).toHaveBeenCalledWith("2025-01-10");

      // 2. Remplir la localisation
      const locationInput = screen.getByTestId("location-input");
      fireEvent.change(locationInput, { target: { value: "Paris" } });
      expect(setLocation).toHaveBeenCalledWith("Paris");

      // 3. Sélectionner les étoiles
      const starsSelect = screen.getByTestId("stars-select");
      fireEvent.change(starsSelect, { target: { value: "5" } });
      expect(setStars).toHaveBeenCalledWith(5);

      // 4. Augmenter le nombre de chambres
      const incrementButton = screen.getByTestId("increment-room-count");
      fireEvent.click(incrementButton);
      expect(handleRoomCountChange).toHaveBeenCalledWith(3);

      // 5. Cocher une chambre
      const checkbox = screen.getByTestId("room-checkbox-0");
      fireEvent.click(checkbox);
      expect(toggleRoomSelection).toHaveBeenCalledWith(0);

      // 6. Appliquer les filtres
      const applyButton = screen.getByTestId("apply-filters-button");
      fireEvent.click(applyButton);
      expect(applyFilterToSelectedRooms).toHaveBeenCalled();

      // 7. Sélectionner un passager
      const passengerButton = screen.getByTestId("passenger-adult-0");
      fireEvent.click(passengerButton);
      expect(togglePassengerSelection).toHaveBeenCalledWith("adult-0");

      // 8. Assigner le passager à une chambre
      const roomCard = screen.getByTestId("room-card-0");
      const addButton = within(roomCard).getByTestId("room-add-button-0");
      fireEvent.click(addButton);
      expect(assignPassengersToRoom).toHaveBeenCalledWith(0);
    });
  });

  describe("Cas particuliers", () => {
    it("devrait désactiver le bouton Appliquer si aucune chambre sélectionnée", () => {
      (useHotelSearchForm as jest.Mock).mockReturnValue(
        createMockHookReturn({ selectedRoomIndices: [] })
      );

      render(<HotelSearchForm />);
      const applyButton = screen.getByTestId("apply-filters-button");
      expect(applyButton).toBeDisabled();
    });

    it("devrait gérer l'absence de passagers", () => {
      render(<HotelSearchForm />);
      const panel = screen.getByTestId("passenger-panel");
      expect(within(panel).getByTestId("no-passengers")).toBeInTheDocument();
    });

    it("ne devrait pas appeler assignPassengersToRoom si aucun passager sélectionné", () => {
      const assignPassengersToRoom = jest.fn();
      (useHotelSearchForm as jest.Mock).mockReturnValue(
        createMockHookReturn({
          assignPassengersToRoom,
          selectedPassengerIds: [],
        })
      );

      render(<HotelSearchForm passengers={mockPassengers} />);
      const roomCard = screen.getByTestId("room-card-0");
      const addButton = within(roomCard).getByTestId("room-add-button-0");
      fireEvent.click(addButton);

      // handleRoomCardClick ne fait rien si selectedPassengerIds.length === 0
      expect(assignPassengersToRoom).not.toHaveBeenCalled();
    });
  });
});
