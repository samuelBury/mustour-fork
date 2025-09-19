import {
  createProductUrl,
  getEditUrl,
  getPeriodDisplay,
  formatDate,
  getCityDisplay,
} from "../utils";
import { OrganigrammeItem } from "@/types/trip";

describe("Utils Functions", () => {
  describe("createProductUrl", () => {
    const mockItem: OrganigrammeItem = {
      id: "1",
      section: "transport",
      departureCity: "Paris",
      arrivalCity: "Nice",
      departureCountry: "France",
      arrivalCountry: "France",
      departureDate: "2024-03-15",
      arrivalDate: "2024-03-15",
      departureTime: "10:00",
    };

    it("should create correct URL for transport", () => {
      const url = createProductUrl("transport", mockItem);
      expect(url).toContain("/dashboard/flight/add");
      expect(url).toContain("departureCity=Paris");
      expect(url).toContain("arrivalCity=Nice");
      expect(url).toContain("departureDate=2024-03-15");
    });

    it("should create correct URL for hebergement", () => {
      const hotelItem: OrganigrammeItem = {
        id: "2",
        section: "hebergement",
        title: "Hotel Luxe",
        address: "123 Rue de la Paix",
        city: "Nice",
        country: "France",
      };

      const url = createProductUrl("hebergement", hotelItem);
      expect(url).toContain("/dashboard/hebergement/create");
      expect(url).toContain("title=Hotel+Luxe");
      expect(url).toContain("city=Nice");
      expect(url).toContain("country=France");
    });

    it("should create base URL when no matching fields", () => {
      const emptyItem: OrganigrammeItem = {
        id: "3",
        section: "other",
      };

      const url = createProductUrl("other", emptyItem);
      expect(url).toBe("/dashboard/other/create");
    });

    it("should return empty string for invalid section", () => {
      const url = createProductUrl("invalid", mockItem);
      expect(url).toBe("");
    });

    it("should handle special characters in parameters", () => {
      const specialItem: OrganigrammeItem = {
        id: "4",
        section: "restaurations",
        title: "Café & Restaurant",
        city: "Saint-Tropez",
        country: "France",
      };

      const url = createProductUrl("restaurations", specialItem);
      expect(url).toContain("title=Caf%C3%A9+%26+Restaurant");
      expect(url).toContain("city=Saint-Tropez");
    });
  });

  describe("getEditUrl", () => {
    it("should return correct edit URL for transport", () => {
      const item: OrganigrammeItem = {
        id: "1",
        section: "transport",
        flightId: "flight-123",
      };

      const url = getEditUrl(item);
      expect(url).toBe("/dashboard/flight/flight-123");
    });

    it("should return correct edit URL for hebergement", () => {
      const item: OrganigrammeItem = {
        id: "2",
        section: "hebergement",
        hostingId: "hosting-456",
      };

      const url = getEditUrl(item);
      expect(url).toBe("/dashboard/hebergement/hosting-456");
    });

    it("should return correct edit URL for transfert", () => {
      const item: OrganigrammeItem = {
        id: "3",
        section: "transfert",
        autocarId: "autocar-789",
      };

      const url = getEditUrl(item);
      expect(url).toBe("/dashboard/autocar/autocar-789");
    });

    it("should return correct edit URL for other section", () => {
      const item: OrganigrammeItem = {
        id: "4",
        section: "other",
        otherId: "other-123",
      };

      const url = getEditUrl(item);
      expect(url).toBe("/dashboard/other/other-123");
    });

    it("should handle undefined ID", () => {
      const item: OrganigrammeItem = {
        id: "5",
        section: "transport",
      };

      const url = getEditUrl(item);
      expect(url).toBe("/dashboard/flight/undefined");
    });
  });

  describe("getPeriodDisplay", () => {
    it("should return 'Aucune' when no pricing period", () => {
      const item: OrganigrammeItem = {
        id: "1",
        section: "hebergement",
      };

      expect(getPeriodDisplay(item)).toBe("Aucune");
    });

    it("should return 'Complète' when pricing period without partials", () => {
      const item: OrganigrammeItem = {
        id: "2",
        section: "hebergement",
        pricingPeriodId: "period-1",
        partialPricings: [],
      };

      expect(getPeriodDisplay(item)).toBe("Complète");
    });

    it("should return partial count when has partial pricings", () => {
      const item: OrganigrammeItem = {
        id: "3",
        section: "hebergement",
        pricingPeriodId: "period-2",
        partialPricings: [
          { id: "p1", tripAccommodationId: "ta1", subPeriodId: "sp1", isPartial: true, createdAt: new Date(), updatedAt: new Date() },
          { id: "p2", tripAccommodationId: "ta1", subPeriodId: "sp2", isPartial: true, createdAt: new Date(), updatedAt: new Date() },
          { id: "p3", tripAccommodationId: "ta1", subPeriodId: "sp3", isPartial: false, createdAt: new Date(), updatedAt: new Date() },
        ],
      };

      expect(getPeriodDisplay(item)).toBe("2 partielle(s)");
    });

    it("should return 'Complète' when all partials are false", () => {
      const item: OrganigrammeItem = {
        id: "4",
        section: "hebergement",
        pricingPeriodId: "period-3",
        partialPricings: [
          { id: "p1", tripAccommodationId: "ta1", subPeriodId: "sp1", isPartial: false, createdAt: new Date(), updatedAt: new Date() },
          { id: "p2", tripAccommodationId: "ta1", subPeriodId: "sp2", isPartial: false, createdAt: new Date(), updatedAt: new Date() },
        ],
      };

      expect(getPeriodDisplay(item)).toBe("Complète");
    });
  });

  describe("formatDate", () => {
    it("should format departure date correctly", () => {
      const date = "2024-03-15T10:00:00Z";
      expect(formatDate(date)).toBe("15/03");
    });

    it("should format check-in date when departure is undefined", () => {
      const checkInDate = "2024-04-20T14:00:00Z";
      expect(formatDate(undefined, checkInDate)).toBe("20/04");
    });

    it("should prioritize departure date over check-in", () => {
      const departureDate = "2024-03-15T10:00:00Z";
      const checkInDate = "2024-04-20T14:00:00Z";
      expect(formatDate(departureDate, checkInDate)).toBe("15/03");
    });

    it("should return empty string when both dates are undefined", () => {
      expect(formatDate(undefined, undefined)).toBe("");
    });

    it("should handle invalid date strings", () => {
      expect(() => formatDate("invalid-date")).toThrow();
    });

    it("should format dates at year boundaries correctly", () => {
      const newYear = "2024-01-01";
      expect(formatDate(newYear)).toBe("01/01");

      const endYear = "2024-12-31";
      expect(formatDate(endYear)).toBe("31/12");
    });
  });

  describe("getCityDisplay", () => {
    it("should return departure city for departure type", () => {
      const item: OrganigrammeItem = {
        id: "1",
        section: "transport",
        departureCity: "Paris",
        arrivalCity: "Nice",
      };

      expect(getCityDisplay(item, "departure")).toBe("Paris");
    });

    it("should return arrival city for arrival type", () => {
      const item: OrganigrammeItem = {
        id: "2",
        section: "transport",
        departureCity: "Paris",
        arrivalCity: "Nice",
      };

      expect(getCityDisplay(item, "arrival")).toBe("Nice");
    });

    it("should fallback to title for departure when no departure city", () => {
      const item: OrganigrammeItem = {
        id: "3",
        section: "hebergement",
        title: "Hotel Luxe",
        city: "Nice",
      };

      expect(getCityDisplay(item, "departure")).toBe("Hotel Luxe");
    });

    it("should fallback to city for departure when no departure city or title", () => {
      const item: OrganigrammeItem = {
        id: "4",
        section: "restaurations",
        city: "Nice",
      };

      expect(getCityDisplay(item, "departure")).toBe("Nice");
    });

    it("should fallback to city for arrival when no arrival city", () => {
      const item: OrganigrammeItem = {
        id: "5",
        section: "hebergement",
        city: "Nice",
      };

      expect(getCityDisplay(item, "arrival")).toBe("Nice");
    });

    it("should return empty string when no applicable fields", () => {
      const item: OrganigrammeItem = {
        id: "6",
        section: "other",
      };

      expect(getCityDisplay(item, "departure")).toBe("");
      expect(getCityDisplay(item, "arrival")).toBe("");
    });

    it("should handle all field types as strings", () => {
      const item: OrganigrammeItem = {
        id: "7",
        section: "transport",
        departureCity: "Paris CDG",
        arrivalCity: "Nice Côte d'Azur",
      };

      expect(getCityDisplay(item, "departure")).toBe("Paris CDG");
      expect(getCityDisplay(item, "arrival")).toBe("Nice Côte d'Azur");
    });
  });
});