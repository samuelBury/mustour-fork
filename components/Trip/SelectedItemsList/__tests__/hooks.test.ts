/**
 * @jest-environment jsdom
 */

// Setup TextEncoder/TextDecoder for Node environment
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

import { renderHook, act, waitFor } from "@testing-library/react";
import { useDocumentsManagement, useItemOrdering } from "../hooks";
import { toast } from "@/components/ui/use-toast";
import { OrganigrammeItem } from "@/types/trip";

// Mocks
jest.mock("@/actions/documents.actions", () => ({
  getProductDocuments: jest.fn(),
  updateProductDocuments: jest.fn(),
}));
jest.mock("@/components/ui/use-toast");
jest.mock("swr", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    data: undefined,
    error: undefined,
    mutate: jest.fn(),
    isValidating: false,
  })),
}));

// Import mocked functions after mocking
import { getProductDocuments, updateProductDocuments } from "@/actions/documents.actions";

const mockItems: OrganigrammeItem[] = [
  {
    id: "1",
    section: "transport",
    order: 0,
    flightId: "flight-1",
    departureCity: "Paris",
    arrivalCity: "Nice",
    departureDate: "2024-03-15",
    pax: 150,
  },
  {
    id: "2",
    section: "hebergement",
    order: 1,
    hostingId: "hosting-1",
    pricingPeriodId: "period-1",
    title: "Hotel Luxe",
    city: "Nice",
    checkInDate: "2024-03-15",
    pax: 75,
  },
  {
    id: "3",
    section: "transfert",
    order: 2,
    autocarId: "autocar-1",
    departureCity: "Nice Airport",
    arrivalCity: "Hotel Luxe",
    departureDate: "2024-03-15",
    pax: 150,
  },
];

describe("useDocumentsManagement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should initialize with default state", () => {
    const { result } = renderHook(() => useDocumentsManagement([]));

    expect(result.current.documentsModal).toEqual({
      isOpen: false,
      item: null,
      documents: [],
      loading: false,
    });
    expect(result.current.documentsCounts).toEqual({});
  });

  it("should get entity info correctly", () => {
    const { result } = renderHook(() => useDocumentsManagement(mockItems));

    const flightEntity = result.current.getEntityInfo(mockItems[0]);
    expect(flightEntity).toEqual({ type: "flight", id: "flight-1" });

    const hostingEntity = result.current.getEntityInfo(mockItems[1]);
    expect(hostingEntity).toEqual({ type: "pricingPeriod", id: "period-1" });

    const autocarEntity = result.current.getEntityInfo(mockItems[2]);
    expect(autocarEntity).toEqual({ type: "autocar", id: "autocar-1" });
  });

  it("should open documents modal and load documents successfully", async () => {
    const mockDocuments = [
      { id: "doc-1", name: "Document 1", url: "url1" },
      { id: "doc-2", name: "Document 2", url: "url2" },
    ];

    (getProductDocuments as jest.Mock).mockResolvedValue({
      success: true,
      documents: mockDocuments,
    });

    const { result } = renderHook(() => useDocumentsManagement(mockItems));

    await act(async () => {
      await result.current.openDocumentsModal(mockItems[0]);
    });

    await waitFor(() => {
      expect(result.current.documentsModal.isOpen).toBe(true);
      expect(result.current.documentsModal.item).toEqual(mockItems[0]);
      expect(result.current.documentsModal.documents).toEqual(mockDocuments);
      expect(result.current.documentsModal.loading).toBe(false);
    });

    expect(getProductDocuments).toHaveBeenCalledWith("flight", "flight-1");
  });

  it("should handle error when loading documents fails", async () => {
    (getProductDocuments as jest.Mock).mockResolvedValue({
      success: false,
      error: "Failed to load documents",
    });

    const { result } = renderHook(() => useDocumentsManagement(mockItems));

    await act(async () => {
      await result.current.openDocumentsModal(mockItems[0]);
    });

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith({
        title: "Erreur",
        description: "Failed to load documents",
        variant: "destructive",
      });
      expect(result.current.documentsModal.loading).toBe(false);
    });
  });

  it("should save documents successfully", async () => {
    const mockDocuments = [{ id: "doc-1", name: "Updated Doc", url: "url1" }];

    (updateProductDocuments as jest.Mock).mockResolvedValue({
      success: true,
    });

    const { result } = renderHook(() => useDocumentsManagement(mockItems));

    // Set initial state
    act(() => {
      result.current.setDocumentsModal({
        isOpen: true,
        item: mockItems[0],
        documents: [],
        loading: false,
      });
    });

    await act(async () => {
      await result.current.handleSaveDocuments(mockDocuments);
    });

    await waitFor(() => {
      expect(updateProductDocuments).toHaveBeenCalledWith(
        "flight",
        "flight-1",
        mockDocuments
      );
      expect(toast).toHaveBeenCalledWith({
        title: "Documents mis à jour",
        description: "Les documents ont été enregistrés avec succès",
      });
      expect(result.current.documentsModal.isOpen).toBe(false);
    });
  });

  it("should handle document deletion", () => {
    const { result } = renderHook(() => useDocumentsManagement(mockItems));

    const mockDocuments = [
      { id: "doc-1", name: "Doc 1", url: "url1" },
      { id: "doc-2", name: "Doc 2", url: "url2" },
    ];

    act(() => {
      result.current.setValue("documents", mockDocuments);
    });

    act(() => {
      result.current.handleDeleteDocument("doc-1");
    });

    const remainingDocs = result.current.watch("documents");
    expect(remainingDocs).toHaveLength(1);
    expect(remainingDocs[0].id).toBe("doc-2");
  });

  it("should show toast when trying to open modal for unsupported item", async () => {
    const unsupportedItem = { ...mockItems[0], flightId: undefined };

    const { result } = renderHook(() => useDocumentsManagement([unsupportedItem]));

    await act(async () => {
      await result.current.openDocumentsModal(unsupportedItem);
    });

    expect(toast).toHaveBeenCalledWith({
      title: "Non disponible",
      description: "Les documents ne sont pas disponibles pour ce type de produit",
      variant: "destructive",
    });
  });
});

describe("useItemOrdering", () => {
  const mockOnReorderItems = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should order items by order property", () => {
    const unorderedItems = [
      { ...mockItems[2], order: 2 },
      { ...mockItems[0], order: 0 },
      { ...mockItems[1], order: 1 },
    ];

    const { result } = renderHook(() =>
      useItemOrdering(unorderedItems, mockOnReorderItems)
    );

    expect(result.current.orderedItems[0].order).toBe(0);
    expect(result.current.orderedItems[1].order).toBe(1);
    expect(result.current.orderedItems[2].order).toBe(2);
  });

  it("should group items by type", () => {
    const { result } = renderHook(() =>
      useItemOrdering(mockItems, mockOnReorderItems)
    );

    // getItemType returns "RETOUR" for transport without direction.aller
    // "HEBERGEMENT" for hebergement
    // For transferts, the key is now "transfert-{direction}-{date}"
    expect(Object.keys(result.current.grouped)).toContain("RETOUR");
    expect(Object.keys(result.current.grouped)).toContain("HEBERGEMENT");
    // Transferts are now grouped by date and direction
    expect(Object.keys(result.current.grouped)).toContain("transfert-no-direction-2024-03-15");
    expect(result.current.grouped["RETOUR"]).toHaveLength(1);
    expect(result.current.grouped["transfert-no-direction-2024-03-15"]).toHaveLength(1);
  });

  it("should move item up correctly", () => {
    const { result } = renderHook(() =>
      useItemOrdering(mockItems, mockOnReorderItems)
    );

    act(() => {
      result.current.handleMove(1, "up");
    });

    expect(mockOnReorderItems).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: "2", order: 0 }),
        expect.objectContaining({ id: "1", order: 1 }),
        expect.objectContaining({ id: "3", order: 2 }),
      ])
    );
  });

  it("should move item down correctly", () => {
    const { result } = renderHook(() =>
      useItemOrdering(mockItems, mockOnReorderItems)
    );

    act(() => {
      result.current.handleMove(0, "down");
    });

    expect(mockOnReorderItems).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: "2", order: 0 }),
        expect.objectContaining({ id: "1", order: 1 }),
        expect.objectContaining({ id: "3", order: 2 }),
      ])
    );
  });

  it("should not move item if at boundary", () => {
    const { result } = renderHook(() =>
      useItemOrdering(mockItems, mockOnReorderItems)
    );

    // Try to move first item up
    act(() => {
      result.current.handleMove(0, "up");
    });

    expect(mockOnReorderItems).not.toHaveBeenCalled();

    // Try to move last item down
    act(() => {
      result.current.handleMove(2, "down");
    });

    expect(mockOnReorderItems).not.toHaveBeenCalled();
  });

  it("should handle empty items array", () => {
    const { result } = renderHook(() =>
      useItemOrdering([], mockOnReorderItems)
    );

    expect(result.current.orderedItems).toEqual([]);
    expect(result.current.grouped).toEqual({});
  });
});