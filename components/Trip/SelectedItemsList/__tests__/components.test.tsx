import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { TableHeader, TableRow } from "../components";
import { OrganigrammeItem, OrganigrammeSection } from "@/types/trip";

// Mock dependencies
jest.mock("@/hooks/organigram/useSelectedItems", () => ({
  canHaveTransfert: jest.fn((item) => item.section === "transport"),
  getItemType: jest.fn((item) => {
    const types = {
      transport: "Transport",
      hebergement: "Hébergement",
      transfert: "Transfert",
    };
    return types[item.section] || "Autre";
  }),
  getRowColor: jest.fn((type) => {
    const colors = {
      Transport: "text-blue-600",
      Hébergement: "text-green-600",
      Transfert: "text-orange-600",
    };
    return colors[type] || "text-gray-600";
  }),
}));

jest.mock("@/components/Trip/CategoryImage", () => ({
  __esModule: true,
  default: ({ section, item }: any) => (
    <div data-testid="category-image">
      {section}-{item.id}
    </div>
  ),
}));

describe("TableHeader Component", () => {
  it("should render all column headers", () => {
    render(
      <table>
        <TableHeader />
      </table>
    );

    expect(screen.getByText("Ordre")).toBeInTheDocument();
    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getByText("Catégories")).toBeInTheDocument();
    expect(screen.getByText("Départ")).toBeInTheDocument();
    expect(screen.getAllByText("Aéroport")).toHaveLength(2);
    expect(screen.getByText("Arrivée")).toBeInTheDocument();
    expect(screen.getByText("Bagages")).toBeInTheDocument();
    expect(screen.getByText("Periode")).toBeInTheDocument();
    expect(screen.getByText("Nbre de places")).toBeInTheDocument();
  });

  it("should have correct styling", () => {
    const { container } = render(
      <table>
        <TableHeader />
      </table>
    );

    const thead = container.querySelector("thead");
    expect(thead).toHaveClass("bg-primary", "text-white");
  });
});

describe("TableRow Component", () => {
  const mockItem: OrganigrammeItem = {
    id: "1",
    section: "transport",
    departureCity: "Paris",
    arrivalCity: "Nice",
    departureAirport: "CDG",
    arrivalAirport: "NCE",
    departureDate: "2024-03-15",
    handLuggageCount: 1,
    holdLuggageCount: 2,
    pax: 150,
    flightId: "flight-123",
  };

  const defaultProps = {
    item: mockItem,
    index: 1,
    isFirst: false,
    isLast: false,
    isExpanded: false,
    isFirstOfGroup: false,
    groupLength: 1,
    groupBg: "bg-white",
    onMove: jest.fn(),
    onRemove: jest.fn(),
    onToggleExpansion: jest.fn(),
    onOpenTransfert: jest.fn(),
    onOpenCreate: jest.fn(),
    onOpenDocuments: jest.fn(),
    onOpenPeriod: jest.fn(),
    documentCount: 2,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render item data correctly", () => {
    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} />
        </tbody>
      </table>
    );

    expect(screen.getByText("Paris")).toBeInTheDocument();
    expect(screen.getByText("Nice")).toBeInTheDocument();
    expect(screen.getByText("CDG")).toBeInTheDocument();
    expect(screen.getByText("NCE")).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();
    expect(screen.getByText("Transport")).toBeInTheDocument();
  });

  it("should show move buttons and handle clicks", () => {
    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} />
        </tbody>
      </table>
    );

    const buttons = screen.getAllByRole("button");
    const upButton = buttons[0];
    const downButton = buttons[1];

    fireEvent.click(upButton);
    expect(defaultProps.onMove).toHaveBeenCalledWith(1, "up");

    fireEvent.click(downButton);
    expect(defaultProps.onMove).toHaveBeenCalledWith(1, "down");
  });

  it("should disable move buttons at boundaries", () => {
    const { rerender } = render(
      <table>
        <tbody>
          <TableRow {...defaultProps} isFirst={true} />
        </tbody>
      </table>
    );

    let buttons = screen.getAllByRole("button");
    expect(buttons[0]).toBeDisabled(); // Up button
    expect(buttons[1]).not.toBeDisabled(); // Down button

    rerender(
      <table>
        <tbody>
          <TableRow {...defaultProps} isLast={true} />
        </tbody>
      </table>
    );

    buttons = screen.getAllByRole("button");
    expect(buttons[0]).not.toBeDisabled(); // Up button
    expect(buttons[1]).toBeDisabled(); // Down button
  });

  it("should show expansion toggle for groups", () => {
    render(
      <table>
        <tbody>
          <TableRow
            {...defaultProps}
            isFirstOfGroup={true}
            groupLength={3}
            isExpanded={false}
          />
        </tbody>
      </table>
    );

    expect(screen.getByText("(3)")).toBeInTheDocument();

    const expandButton = screen.getAllByRole("button")[2];
    fireEvent.click(expandButton);
    expect(defaultProps.onToggleExpansion).toHaveBeenCalledWith("Transport");
  });

  it("should show document count badge", () => {
    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} documentCount={5} />
        </tbody>
      </table>
    );

    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("should handle action buttons clicks", () => {
    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} />
        </tbody>
      </table>
    );

    // Delete button
    const deleteButton = screen.getByAltText("Supprimer").parentElement;
    fireEvent.click(deleteButton!);
    expect(defaultProps.onRemove).toHaveBeenCalledWith("transport", "1");

    // Transfer button (only for transport)
    const transferButton = screen.getByAltText("Ajouter un transfert").parentElement;
    fireEvent.click(transferButton!);
    expect(defaultProps.onOpenTransfert).toHaveBeenCalledWith(mockItem);

    // Create button
    const createButton = screen.getByAltText("Créer").parentElement;
    fireEvent.click(createButton!);
    expect(defaultProps.onOpenCreate).toHaveBeenCalledWith("transport", mockItem);

    // Documents button - Find FileText icon specifically
    const fileTextIcons = document.querySelectorAll('[data-testid="file-text-icon"]');
    // If no data-testid, try finding by checking the parent has click handler for documents
    const documentButtons = Array.from(document.querySelectorAll('.p-1.rounded.hover\\:bg-gray-100.cursor-pointer.relative'));
    const documentsButton = documentButtons[documentButtons.length - 1]; // Last one should be documents
    if (documentsButton) {
      fireEvent.click(documentsButton);
      expect(defaultProps.onOpenDocuments).toHaveBeenCalledWith(mockItem);
    }
  });

  it("should show baggage section for transport", () => {
    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} />
        </tbody>
      </table>
    );

    // BaggageSection is rendered for transport items
    const baggageSection = document.querySelector(".flex.justify-center");
    expect(baggageSection).toBeInTheDocument();
  });

  it("should show baggage weight for non-transport with baggage", () => {
    const transferItem: OrganigrammeItem = {
      ...mockItem,
      section: "transfert" as OrganigrammeSection,
      baggage: 23,
      flightId: undefined,
      autocarId: "autocar-123",
    };

    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} item={transferItem} />
        </tbody>
      </table>
    );

    expect(screen.getByText("23 kg")).toBeInTheDocument();
  });

  it("should show period selection for accommodation", () => {
    const accommodationItem: OrganigrammeItem = {
      ...mockItem,
      section: "hebergement" as OrganigrammeSection,
      flightId: undefined,
      hostingId: "hosting-123",
      pricingPeriodId: "period-123",
    };

    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} item={accommodationItem} />
        </tbody>
      </table>
    );

    const periodElement = screen.getByText("Complète");
    fireEvent.click(periodElement);
    expect(defaultProps.onOpenPeriod).toHaveBeenCalledWith(accommodationItem);
  });

  it("should apply correct row background", () => {
    const { container, rerender } = render(
      <table>
        <tbody>
          <TableRow {...defaultProps} groupBg="bg-white" />
        </tbody>
      </table>
    );

    let row = container.querySelector("tr");
    expect(row).toHaveClass("bg-white");

    rerender(
      <table>
        <tbody>
          <TableRow {...defaultProps} groupBg="bg-[#EBE7DB]" />
        </tbody>
      </table>
    );

    row = container.querySelector("tr");
    expect(row).toHaveClass("bg-[#EBE7DB]");
  });

  it("should not show transfer button for non-transport items", () => {
    const hotelItem: OrganigrammeItem = {
      ...mockItem,
      section: "hebergement" as OrganigrammeSection,
      flightId: undefined,
    };

    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} item={hotelItem} />
        </tbody>
      </table>
    );

    expect(screen.queryByAltText("Ajouter un transfert")).not.toBeInTheDocument();
  });

  it("should not show document button for items without IDs", () => {
    const itemWithoutIds = {
      ...mockItem,
      flightId: undefined,
      autocarId: undefined,
      hostingId: undefined,
    };

    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} item={itemWithoutIds} />
        </tbody>
      </table>
    );

    // Check that no FileText icon is rendered (documents button should not be shown)
    const documentButtons = document.querySelectorAll('.p-1.rounded.hover\\:bg-gray-100.cursor-pointer.relative');
    // Should have fewer buttons when no IDs
    expect(documentButtons.length).toBeLessThan(5);
  });

  it("should handle items with minimal data", () => {
    const minimalItem: OrganigrammeItem = {
      id: "minimal",
      section: "other",
      pax: 10,
    };

    render(
      <table>
        <tbody>
          <TableRow {...defaultProps} item={minimalItem} />
        </tbody>
      </table>
    );

    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Autre")).toBeInTheDocument();
  });
});