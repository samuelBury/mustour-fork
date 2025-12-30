import { screen, fireEvent, within } from "@testing-library/react";
import { render } from "./testUtils";
import "@testing-library/jest-dom";
import HotelSearchForm from "../index";
import { PassengerInfo } from "../types";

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

// Mock du hook de recherche (fait des appels API)
jest.mock("../useMultiRoomHotelSearch", () => ({
  useMultiRoomHotelSearch: jest.fn(() => ({
    state: {
      phase: "idle",
      hotels: [],
      selectedHotel: null,
      isSearching: false,
      error: null,
    },
    searchHotels: jest.fn(),
    selectHotel: jest.fn(),
    resetSearch: jest.fn(),
  })),
}));

// Mock des données
const mockPassengers: PassengerInfo[] = [
  { type: "adult", index: 0, label: "Adulte 1" },
  { type: "adult", index: 1, label: "Adulte 2" },
  { type: "child", index: 0, label: "Enfant 1" },
];

describe("HotelSearchForm", () => {

  describe("Formulaire complet", () => {
    it("devrait permettre de remplir tout le formulaire", () => {
      render(<HotelSearchForm passengers={mockPassengers} />, {
        passengers: mockPassengers,
        initialRoomCount: 2,
      });

      // 1. Remplir les dates
      const checkInInput = screen.getByTestId("check-in-date");
      const checkOutInput = screen.getByTestId("check-out-date");
      fireEvent.change(checkInInput, { target: { value: "2025-01-01" } });
      fireEvent.change(checkOutInput, { target: { value: "2025-01-10" } });
      expect(checkInInput).toHaveValue("2025-01-01");
      expect(checkOutInput).toHaveValue("2025-01-10");

      // 2. Remplir la localisation
      const locationInput = screen.getByTestId("location-input");
      fireEvent.change(locationInput, { target: { value: "Paris" } });
      expect(locationInput).toHaveValue("Paris");

      // 3. Sélectionner les étoiles
      const starsSelect = screen.getByTestId("stars-select");
      fireEvent.change(starsSelect, { target: { value: "5" } });
      expect(starsSelect).toHaveValue("5");

      // 4. Vérifier qu'on a 2 chambres
      expect(screen.getByTestId("room-checkbox-0")).toBeInTheDocument();
      expect(screen.getByTestId("room-checkbox-1")).toBeInTheDocument();

      // 5. Vérifier qu'on peut désélectionner une chambre
      const checkbox0 = screen.getByTestId("room-checkbox-0");
      const checkbox1 = screen.getByTestId("room-checkbox-1");

      // Les deux sont cochées par défaut
      expect(checkbox0).toBeChecked();
      expect(checkbox1).toBeChecked();

      // Décocher la première
      fireEvent.click(checkbox0);
      expect(checkbox0).not.toBeChecked();

      // Le bouton reste activé car checkbox1 est toujours cochée
      const applyButton = screen.getByTestId("apply-filters-button");
      expect(applyButton).not.toBeDisabled();

      // Décocher la deuxième également
      fireEvent.click(checkbox1);
      expect(checkbox1).not.toBeChecked();

      // 6. Maintenant le bouton devrait être désactivé (aucune chambre sélectionnée)
      expect(applyButton).toBeDisabled();

      // 7. Sélectionner un passager
      const passengerButton = screen.getByTestId("passenger-adult-0");
      fireEvent.click(passengerButton);
      // Le passager devrait être sélectionné (visuellement)

      // 8. Assigner le passager à une chambre
      const roomCard = screen.getByTestId("room-card-0");
      const addButton = within(roomCard).getByTestId("room-add-button-0");
      fireEvent.click(addButton);
      // Le passager devrait maintenant être assigné à la chambre
    });
  });

  describe("Cas particuliers", () => {
    it("devrait désactiver le bouton Appliquer si aucune chambre sélectionnée", () => {
      render(<HotelSearchForm passengers={mockPassengers} />, {
        passengers: mockPassengers,
        initialRoomCount: 1,
      });

      // Décocher la chambre par défaut
      const checkbox = screen.getByTestId("room-checkbox-0");
      fireEvent.click(checkbox);

      const applyButton = screen.getByTestId("apply-filters-button");
      expect(applyButton).toBeDisabled();
    });

    it("devrait gérer l'absence de passagers", () => {
      render(<HotelSearchForm passengers={[]} />, {
        passengers: [],
        initialRoomCount: 1,
      });
      const panel = screen.getByTestId("passenger-panel");
      expect(within(panel).getByTestId("no-passengers")).toBeInTheDocument();
    });

    it("ne devrait pas assigner si aucun passager sélectionné", () => {
      render(<HotelSearchForm passengers={mockPassengers} />, {
        passengers: mockPassengers,
        initialRoomCount: 1,
      });

      const roomCard = screen.getByTestId("room-card-0");
      const addButton = within(roomCard).getByTestId("room-add-button-0");

      // Vérifier qu'aucun passager n'est assigné initialement
      const passengerList = within(roomCard).queryByTestId("assigned-passengers");
      expect(passengerList).not.toBeInTheDocument();

      // Cliquer sur le bouton ajouter sans sélectionner de passager
      fireEvent.click(addButton);

      // Toujours pas de passagers assignés
      expect(within(roomCard).queryByTestId("assigned-passengers")).not.toBeInTheDocument();
    });
  });
});
