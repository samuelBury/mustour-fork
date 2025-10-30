import { useMemo, useCallback } from "react";
import {
  OrganigrammeItem,
  TemporaryProductsCollection,
  TemporaryProduct,
  OrganigrammeSection,
} from "@/types/trip";

// Parse temporary products JSON safely
function parseTemporaryProducts(json: unknown): TemporaryProductsCollection {
  try {
    if (typeof json === "string") {
      return JSON.parse(json);
    }
    if (json && typeof json === "object") {
      return json as TemporaryProductsCollection;
    }
    return { flights: [], transfers: [], accommodations: [] };
  } catch (error) {
    console.error("Error parsing temporary products:", error);
    return { flights: [], transfers: [], accommodations: [] };
  }
}

// Convert temporary product to OrganigrammeItem
function convertTemporaryToOrganigrammeItem(
  temp: TemporaryProduct,
  section: OrganigrammeSection
): OrganigrammeItem {
  const item: OrganigrammeItem = {
    id: temp.id,
    isTemporary: true,
    temporaryData: temp.searchData,
    order: temp.order,
    section: section as OrganigrammeSection,
  };

  // Add direction for flights and transfers
  if (temp.direction) {
    item.direction = {
      aller: temp.direction === "aller",
      retour: temp.direction === "retour",
    };
  }

  // Map search data to display fields based on product type
  if (temp.productType === "flight") {
    // Map flight fields for display
    item.departureCountry = temp.searchData.departureCountry as string;
    item.departureCity = temp.searchData.departureCity as string;
    item.departureLocation = temp.searchData.departureLocation as string;
    item.arrivalCountry = temp.searchData.arrivalCountry as string;
    item.arrivalCity = temp.searchData.arrivalCity as string;
    item.arrivalLocation = temp.searchData.arrivalLocation as string;
    item.departureDate = temp.searchData.departureDate as any;
    item.arrivalDate = temp.searchData.arrivalDate as any;
    item.departureTime = temp.searchData.departureTime as string;
    item.transportCompany =
      (temp.searchData.transportCompany as string) || "Compagnie à définir";
    item.transportNumber =
      (temp.searchData.transportNumber as string) || "Vol à définir";
    item.departureTerminal = temp.searchData.departureTerminal as string;
  } else if (temp.productType === "autocar") {
    // Map autocar/transfer fields for display
    item.departureCountry = temp.searchData.departureCountry as string;
    item.departureCity = temp.searchData.departureCity as string;
    item.arrivalCity = temp.searchData.arrivalCity as string;
    item.arrivalCountry = temp.searchData.arrivalCountry as string;
    item.departureDate = temp.searchData.departureDate as string;
    item.arrivalDate = temp.searchData.arrivalDate as string;
    item.departureGateTime = temp.searchData.departureGateTime as string;
    item.transportNumber = temp.searchData.transportNumber as string;
    item.departureTerminal = temp.searchData.departureTerminal as string;
  } else if (temp.productType === "hosting") {
    // Map hosting fields for display
    item.title = (temp.searchData.title as string) || "Hébergement à définir";
    item.address = temp.searchData.address as string;
    item.city = temp.searchData.city as string;
    item.country = temp.searchData.country as string;
  }

  return item;
}

export function useOrganigrammeWithTemporary(tripData?: any) {
  const mergedItems = useMemo(() => {
    if (!tripData) {
      return {
        transport: [],
        transfert: [],
        hebergement: [],
        restaurations: [],
        activites: [],
        other: [],
      };
    }

    // Parse temporary products from the trip
    const temporaryProducts = parseTemporaryProducts(
      tripData?.temporaryProducts
    );

    // Convert temporary products to OrganigrammeItems
    const tempFlights = temporaryProducts.flights.map((temp) =>
      convertTemporaryToOrganigrammeItem(temp, "transport")
    );

    const tempTransfers = temporaryProducts.transfers.map((temp) =>
      convertTemporaryToOrganigrammeItem(temp, "transfert")
    );

    const tempAccommodations = temporaryProducts.accommodations.map((temp) =>
      convertTemporaryToOrganigrammeItem(temp, "hebergement")
    );

    // Merge real and temporary items
    return {
      transport: [...(tripData.flights || []), ...tempFlights],
      transfert: [...(tripData.transfers || []), ...tempTransfers],
      hebergement: [...(tripData.accommodations || []), ...tempAccommodations],
      restaurations: [],
      activites: [],
      other: [],
    };
  }, [tripData]);

  // Method to get items with a specific item removed (optimistic update)
  const getItemsWithoutItem = useCallback(
    (section: OrganigrammeSection, itemId: string) => {
      return {
        ...mergedItems,
        [section]: mergedItems[section].filter((item) => item.id !== itemId),
      };
    },
    [mergedItems]
  );

  // Convert merged items to flat array
  const getAllItemsFlat = useCallback(() => {
    const itemsArray: OrganigrammeItem[] = [];
    Object.entries(mergedItems).forEach(([section, sectionItems]) => {
      sectionItems.forEach((item) => {
        itemsArray.push({
          ...item,
          section: section as OrganigrammeSection,
        });
      });
    });
    return itemsArray.sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [mergedItems]);

  return {
    mergedItems,
    getItemsWithoutItem,
    getAllItemsFlat,
  };
}
