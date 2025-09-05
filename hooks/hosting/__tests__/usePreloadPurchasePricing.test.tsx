import { renderHook } from "@testing-library/react";
import useSWR from "swr";
import {
  usePreloadPurchasePricing,
  usePreloadedPricingForDate,
  getPriceForAgeType,
  getRoomPricingForDate,
} from "../usePreloadPurchasePricing";
import {
  PricingDate,
  RoomPricingApiResponse,
  RoomPricing,
  AgeTypeFormData,
  RoomType,
  AgeTypePrice,
} from "@/types/hostingPricing";

// --- Configuration Jest ---
jest.mock("swr");

// Petit helper strictement typé pour manipuler le mock de useSWR
const asMock = <T extends (...args: unknown[]) => unknown>(fn: T): jest.Mock =>
  fn as unknown as jest.Mock;

// Utilitaire pour capturer la première valeur des clés passées à SWR
type SWRMockImpl = (
  key: string[] | null,
  fetcher: ((urls: string[]) => Promise<unknown>) | undefined,
  config?: Record<string, unknown>
) => { data?: unknown; error?: Error };

describe("usePreloadPurchasePricing", () => {
  const mockedUseSWR = asMock(useSWR);

  const hostingId = "H1";
  const periodId = "P1";
  const subPeriodId = "SP1";

  // Dates ISO (YYYY-MM-DD)
  const d1 = "2025-01-10";
  const d2 = "2025-01-11";
  const d3 = "2025-01-12";

  // Helpers de données fortement typées
  const ageTypeChild: AgeTypeFormData = {
    id: "AT_CHILD",
    label: "Child",
    minAge: 2,
    maxAge: 12,
    isActive: true,
    baseType: "CHILD",
  };
  const ageTypeAdult: AgeTypeFormData = {
    id: "AT_ADULT",
    label: "Adult",
    minAge: 13,
    maxAge: 99,
    isActive: true,
    baseType: "ADULT",
  };

  const roomA: RoomType = {
    id: "R_A",
    name: "Room A",
    totalRooms: 1,
  };
  const roomB: RoomType = {
    id: "R_B",
    name: "Room B",
    totalRooms: 1,
  };

  const roomAPricingForD1: RoomPricing = {
    roomId: "R_A",
    basePrice: 100,
    minimumPrice: 80,
    ageTypePrices: [
      { ageTypeId: "AT_ADULT", price: 100, position: 1 },
      { ageTypeId: "AT_CHILD", price: 60, position: 1 },
    ] as AgeTypePrice[],
  };

  const roomBPricingForD1: RoomPricing = {
    roomId: "R_B",
    basePrice: 140,
    minimumPrice: 100,
    ageTypePrices: [
      { ageTypeId: "AT_ADULT", price: 140, position: 1 },
    ] as AgeTypePrice[],
  };

  const apiResponseForD1: RoomPricingApiResponse = {
    roomsPricing: [roomAPricingForD1, roomBPricingForD1],
    rooms: [roomA, roomB],
    ageTypes: [ageTypeAdult, ageTypeChild],
  };

  // D2 simulera un "fulfilled" mais sans roomsPricing (pas de données pour ce jour)
  const apiResponseForD2: RoomPricingApiResponse = {
    roomsPricing: [],
    rooms: [roomA, roomB],
    ageTypes: [ageTypeAdult, ageTypeChild],
  };

  // Liste de dates reçues par le hook (ce sont les dates d'achat à précharger)
  const purchaseDatesData: PricingDate[] = [
    {
      id: "PD_D1",
      date: new Date(`${d1}T12:00:00.000Z`),
      hasData: true,
      isActive: true,
      type: "purchase",
    },
    {
      id: "PD_D2",
      date: new Date(`${d2}T12:00:00.000Z`),
      hasData: true,
      isActive: true,
      type: "purchase",
    },
    {
      id: "PD_D3",
      date: new Date(`${d3}T12:00:00.000Z`),
      hasData: false,
      isActive: true,
      type: "purchase",
    }, // pas de données côté API
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("désactive le préchargement si enabled=false ou paramètres manquants et ne lance pas SWR", () => {
    // SWR ne doit pas être appelé (clé null)
    mockedUseSWR.mockImplementation(((key: unknown) => {
      expect(key).toBeNull();
      return { data: undefined, error: undefined };
    }) as unknown as SWRMockImpl);

    const { result } = renderHook(() =>
      usePreloadPurchasePricing({
        hostingId,
        periodId: undefined,
        subPeriodId,
        purchaseDatesData,
        enabled: false,
      })
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.summary.totalDates).toBe(3);
    // Lorsqu'une date a hasData=false, elle est marquée isLoaded=true immédiatement
    expect(result.current.summary.loadedDates).toBe(1);
    expect(result.current.summary.datesWithData).toBe(0);
    expect(result.current.isPreloadComplete).toBe(false);
  });

  it("construit correctement les clés SWR et agrège les réponses (succès + vide + erreur)", async () => {
    // On veut capturer les clés passées à SWR (les URLs) et simuler une réponse mixte
    mockedUseSWR.mockImplementation(((key: unknown, _fetcher: unknown) => {
      // Les clés sont un tableau d'URLs
      expect(Array.isArray(key)).toBe(true);
      const keys = key as string[];

      // Vérifie la forme des URLs
      for (const url of keys) {
        expect(
          url.startsWith("/api/room-pricing?hostingId=H1&periodId=P1")
        ).toBe(true);
        expect(url.includes("&pricingType=PURCHASE")).toBe(true);
        expect(url.includes("&subPeriodId=SP1")).toBe(true);
        expect(url.includes("&pricingDateId=")).toBe(true);
      }

      // On simule ce que le hook construit via Promise.allSettled,
      // c.-à-d. un tableau d'objets { url, data, error }
      const swrData = [
        { url: keys[0], data: apiResponseForD1, error: null },
        { url: keys[1], data: apiResponseForD2, error: null },
        // D3 n'est PAS inclus dans les clés car hasData=false
      ];

      return { data: swrData, error: undefined };
    }) as unknown as SWRMockImpl);

    const { result } = renderHook(() =>
      usePreloadPurchasePricing({
        hostingId,
        periodId,
        subPeriodId,
        purchaseDatesData,
        enabled: true,
      })
    );

    // Etat global
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeUndefined();

    // Résumé
    expect(result.current.summary.totalDates).toBe(3);
    // loadedDates = 2 dates avec data reçue (D1, D2) + 1 date hasData=false (D3)
    expect(result.current.summary.loadedDates).toBe(3);
    // datesWithData = celles qui ont au moins une room (>0). D1 a 2 rooms, D2 en a 0
    expect(result.current.summary.datesWithData).toBe(1);
    // totalRooms = max rooms d'une date => D1 en a 2
    expect(result.current.summary.totalRooms).toBe(2);
    // totalAgeTypes = Adult + Child => 2
    expect(result.current.summary.totalAgeTypes).toBe(2);

    // D1 doit être peuplé
    const d1State = result.current.purchaseDates[d1];
    expect(d1State).toBeDefined();
    expect(d1State?.hasData).toBe(true);
    expect(d1State?.isLoaded).toBe(true);
    expect(d1State?.rooms).toHaveLength(2);
    expect(d1State?.rooms[0].roomId).toBe("R_A");
    expect(d1State?.rooms[0].basePrice).toBe(100);
    expect(d1State?.rooms[0].ageTypePrices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ageTypeId: "AT_ADULT",
          price: 100,
          position: 1,
        }),
        expect.objectContaining({
          ageTypeId: "AT_CHILD",
          price: 60,
          position: 1,
        }),
      ])
    );

    // D2 existe mais sans rooms
    const d2State = result.current.purchaseDates[d2];
    expect(d2State).toBeDefined();
    expect(d2State?.hasData).toBe(true);
    expect(d2State?.isLoaded).toBe(true);
    expect(d2State?.rooms).toHaveLength(0);

    // D3: hasData=false -> isLoaded=true immédiatement, rooms=[]
    const d3State = result.current.purchaseDates[d3];
    expect(d3State).toBeDefined();
    expect(d3State?.hasData).toBe(false);
    expect(d3State?.isLoaded).toBe(true);
    expect(d3State?.rooms).toHaveLength(0);

    // Fin de préchargement: toutes les dates "hasData=true" sont chargées
    // loadedDates (3) >= dates avec hasData=true (2), donc isPreloadComplete = true
    expect(result.current.isPreloadComplete).toBe(true);
  });

  it("propage l'erreur SWR et marque les dates manquantes comme non chargées", () => {
    const swrErr = new Error("network down");

    mockedUseSWR.mockImplementation(((key: unknown) => {
      // Deux dates dans les clés (D1, D2). On renvoie une erreur globale SWR.
      expect(Array.isArray(key)).toBe(true);
      return { data: undefined, error: swrErr };
    }) as unknown as SWRMockImpl);

    const { result } = renderHook(() =>
      usePreloadPurchasePricing({
        hostingId,
        periodId,
        subPeriodId,
        purchaseDatesData,
        enabled: true,
      })
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBe("network down");

    // D1/D2: hasData=true mais pas de data -> isLoaded=false et error renseignée
    expect(result.current.purchaseDates[d1].isLoaded).toBe(false);
    expect(result.current.purchaseDates[d1].error).toBe("network down");
    expect(result.current.purchaseDates[d2].isLoaded).toBe(false);
    expect(result.current.purchaseDates[d2].error).toBe("network down");

    // D3: hasData=false -> isLoaded=true
    expect(result.current.purchaseDates[d3].isLoaded).toBe(true);
  });

  it("utilitaires: usePreloadedPricingForDate, getPriceForAgeType, getRoomPricingForDate", () => {
    // Mock SWR avec data pour D1 uniquement
    mockedUseSWR.mockImplementation(((key: unknown) => {
      if (Array.isArray(key)) {
        const keys = key as string[];
        const swrData = [
          { url: keys[0], data: apiResponseForD1, error: null },
          { url: keys[1], data: apiResponseForD2, error: null },
        ];
        return { data: swrData, error: undefined };
      }
      return { data: undefined, error: undefined };
    }) as unknown as SWRMockImpl);

    const { result } = renderHook(() =>
      usePreloadPurchasePricing({
        hostingId,
        periodId,
        subPeriodId,
        purchaseDatesData,
        enabled: true,
      })
    );

    // usePreloadedPricingForDate (via renderHook)
    const { result: d1Picked } = renderHook(() =>
      usePreloadedPricingForDate(result.current, d1)
    );
    expect(d1Picked.current).not.toBeNull();
    expect(d1Picked.current?.date).toBe(d1);
    expect(d1Picked.current?.rooms).toHaveLength(2);

    // getPriceForAgeType
    const priceAdultA = getPriceForAgeType(
      result.current,
      d1,
      "R_A",
      "AT_ADULT",
      1
    );
    expect(priceAdultA).toBe(100);

    const priceChildA = getPriceForAgeType(
      result.current,
      d1,
      "R_A",
      "AT_CHILD",
      1
    );
    expect(priceChildA).toBe(60);

    const priceMissing = getPriceForAgeType(
      result.current,
      d1,
      "R_A",
      "AT_CHILD",
      2
    );
    expect(priceMissing).toBeNull();

    // getRoomPricingForDate
    const roomAForD1 = getRoomPricingForDate(result.current, d1, "R_A");
    expect(roomAForD1).not.toBeNull();
    expect(roomAForD1?.roomName).toBe("Room A");
    expect(roomAForD1?.basePrice).toBe(100);

    const missingRoom = getRoomPricingForDate(result.current, d1, "R_X");
    expect(missingRoom).toBeNull();
  });
});
