import { useWatch } from "react-hook-form";
import { Control } from "react-hook-form";
import { FlightFormData } from "@/types/flight";
import { useMemo } from "react";
import {
  PurchaseCost,
  SeatPurchaseItem,
  SeatPurchaseData,
} from "@/types/seatPurchase";

// Fonctions utilitaires pour la recherche de correspondances
const findExactMatch = (
  purchases: SeatPurchaseItem[],
  seatClass: string,
  category: string,
  ageTypeId?: string,
  isAllAges?: boolean
) => {
  return purchases.find(
    (purchase) =>
      purchase.seatClass === seatClass &&
      purchase.category === category &&
      (isAllAges ? purchase.isAllAges : purchase.ageTypeId === ageTypeId)
  );
};

const findPartialMatch = (
  purchases: SeatPurchaseItem[],
  matchCriteria: {
    seatClass?: string;
    category?: string;
  }
) => {
  return purchases.find((purchase) => {
    if (matchCriteria.seatClass && matchCriteria.category) {
      return (
        purchase.seatClass === matchCriteria.seatClass &&
        purchase.category === matchCriteria.category
      );
    }
    if (matchCriteria.seatClass) {
      return purchase.seatClass === matchCriteria.seatClass;
    }
    if (matchCriteria.category) {
      return purchase.category === matchCriteria.category;
    }
    return false;
  });
};

const createPurchaseCostResult = (
  purchase: SeatPurchaseItem | undefined,
  matchType: PurchaseCost["matchType"]
): PurchaseCost => {
  if (!purchase) {
    return {
      basePrice: 0,
      airportTax: 0,
      totalCost: 0,
      matchType: "none",
    };
  }

  return {
    basePrice: purchase.basePrice || 0,
    airportTax: purchase.airportTax || 0,
    totalCost: (purchase.basePrice || 0) + (purchase.airportTax || 0),
    matchType,
    sourcePurchaseId: purchase.id,
  };
};

export const useSeatPurchaseData = (
  control: Control<FlightFormData>
): SeatPurchaseData => {
  // Surveiller les achats en temps réel
  const watchedPurchases = useWatch({
    control,
    name: "seatPurchases",
    defaultValue: [],
  });

  // Calculer les totaux et statistiques
  const data = useMemo(() => {
    // Fonction pour trouver le meilleur prix d'achat correspondant
    const getPurchaseCost = (
      seatClass: string,
      category: string,
      ageTypeId?: string,
      isAllAges?: boolean
    ): PurchaseCost => {
      if (!watchedPurchases || watchedPurchases.length === 0) {
        return createPurchaseCostResult(undefined, "none");
      }

      // Recherche d'une correspondance exacte
      const exactMatch = findExactMatch(
        watchedPurchases,
        seatClass,
        category,
        ageTypeId,
        isAllAges
      );
      if (exactMatch) {
        return createPurchaseCostResult(exactMatch, "exact");
      }

      // Recherche partielle : classe + catégorie
      const partialClassCategory = findPartialMatch(watchedPurchases, {
        seatClass,
        category,
      });
      if (partialClassCategory) {
        return createPurchaseCostResult(
          partialClassCategory,
          "partial-class-category"
        );
      }

      // Recherche partielle : classe seulement
      const partialClass = findPartialMatch(watchedPurchases, { seatClass });
      if (partialClass) {
        return createPurchaseCostResult(partialClass, "partial-class");
      }

      // Recherche partielle : catégorie seulement
      const partialCategory = findPartialMatch(watchedPurchases, { category });
      if (partialCategory) {
        return createPurchaseCostResult(partialCategory, "partial-category");
      }

      // Fallback : prendre le premier achat disponible
      const fallback = watchedPurchases[0];
      return createPurchaseCostResult(fallback, fallback ? "fallback" : "none");
    };

    if (!watchedPurchases || watchedPurchases.length === 0) {
      return {
        getPurchaseCost,
      };
    }

    return {
      getPurchaseCost,
    };
  }, [watchedPurchases]);

  return data;
};
