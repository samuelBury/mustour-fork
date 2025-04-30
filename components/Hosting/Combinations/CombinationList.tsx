"use client";

import { useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";
import Button from "@/components/Button";
import { AgeType } from "@prisma/client";

interface AgeTypeItem {
  ageTypeId: string;
  count: number;
  ageType: AgeType;
}

interface CombinationWithDetails {
  id: string;
  name: string;
  ageTypes: AgeTypeItem[];
}

// Interface qui correspond au type PriceData de usePricing.ts
interface PriceData {
  id?: string;
  roomTypeId?: string;
  subPeriodId?: string;
  ageTypeCombinationId?: string;
  ageTypeId: string;
  position?: number;
  count: number;
  purchasePrice: number;
  sellingPrice: number;
  ageType?: {
    id?: string;
    label: string;
    iconClass?: string;
    outsideParentRoom?: boolean;
  };
}

interface CombinationListProps {
  combinations: CombinationWithDetails[];
  selectedCombinationId: string | null;
  isLoading: boolean;
  onSelect: (combinationId: string) => void;
  pricesByCombination?: Record<string, PriceData[]>;
}

// Hook pour calculer les prix par type d'âge et le total
const useCombinationPrices = (
  combination: CombinationWithDetails,
  pricesByCombination?: Record<string, PriceData[]>
) => {
  return useMemo(() => {
    // Valeurs par défaut
    const result = {
      totalSellingPrice: 0,
      pricesByAgeType: new Map<string, number[]>(),
      hasPrices: false,
    };

    // Si pas de prix disponibles, retourner les valeurs par défaut
    if (!pricesByCombination || !pricesByCombination[combination.id]) {
      return result;
    }

    const prices = pricesByCombination[combination.id];
    result.hasPrices = prices.length > 0;

    // Calculer le total
    result.totalSellingPrice = prices.reduce(
      (sum, price) => sum + (price.sellingPrice || 0),
      0
    );

    // Regrouper les prix par type d'âge
    prices.forEach((price) => {
      if (!result.pricesByAgeType.has(price.ageTypeId)) {
        result.pricesByAgeType.set(price.ageTypeId, []);
      }
      result.pricesByAgeType.get(price.ageTypeId)?.push(price.sellingPrice);
    });

    return result;
  }, [combination, pricesByCombination]);
};

export default function CombinationList({
  combinations,
  selectedCombinationId,
  isLoading,
  onSelect,
  pricesByCombination,
}: CombinationListProps) {
  // Précalculer les prix pour toutes les combinaisons en dehors de la boucle
  const combinationPricesMap = useMemo(() => {
    const pricesMap = new Map<
      string,
      {
        totalSellingPrice: number;
        pricesByAgeType: Map<string, number[]>;
        hasPrices: boolean;
      }
    >();

    if (combinations) {
      combinations.forEach((combination) => {
        // Valeurs par défaut
        const result = {
          totalSellingPrice: 0,
          pricesByAgeType: new Map<string, number[]>(),
          hasPrices: false,
        };

        // Si pas de prix disponibles, utiliser les valeurs par défaut
        if (!pricesByCombination || !pricesByCombination[combination.id]) {
          pricesMap.set(combination.id, result);
          return;
        }

        const prices = pricesByCombination[combination.id];
        result.hasPrices = prices.length > 0;

        // Calculer le total
        result.totalSellingPrice = prices.reduce(
          (sum, price) => sum + (price.sellingPrice || 0),
          0
        );

        // Regrouper les prix par type d'âge
        prices.forEach((price) => {
          if (!result.pricesByAgeType.has(price.ageTypeId)) {
            result.pricesByAgeType.set(price.ageTypeId, []);
          }
          result.pricesByAgeType.get(price.ageTypeId)?.push(price.sellingPrice);
        });

        pricesMap.set(combination.id, result);
      });
    }

    return pricesMap;
  }, [combinations, pricesByCombination]);

  if (isLoading) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500">Chargement des combinaisons...</p>
      </div>
    );
  }

  if (!combinations || combinations.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500">
          Aucune combinaison disponible pour ce type de chambre.
        </p>
        <p className="text-gray-500 text-sm mt-2">
          Créez des combinaisons dans la section "Combinaisons" pour pouvoir
          définir des tarifs.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <h3 className="font-medium text-gray-800">
        Sélectionnez une combinaison pour définir ses tarifs:
      </h3>
      <div className="grid grid-cols-1 gap-2">
        {combinations.map((combination) => {
          const { totalSellingPrice, pricesByAgeType, hasPrices } =
            combinationPricesMap.get(combination.id) || {
              totalSellingPrice: 0,
              pricesByAgeType: new Map<string, number[]>(),
              hasPrices: false,
            };

          return (
            <div
              key={combination.id}
              className={`border rounded-md p-3 ${
                selectedCombinationId === combination.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-blue-300"
              }`}
            >
              <Button
                variant="transparent"
                className="w-full text-left"
                onClick={() => onSelect(combination.id)}
              >
                <div className="flex flex-col w-full">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{combination.name}</span>
                    {hasPrices && (
                      <span className="text-green-600 font-medium">
                        Total: {totalSellingPrice.toFixed(2)} €
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap mt-1 text-sm text-gray-600">
                    {combination.ageTypes.map((item) => {
                      const iconClass =
                        item.ageType.iconClass || "fa-solid fa-child";
                      const prices = pricesByAgeType.get(item.ageTypeId) || [];

                      return (
                        <div
                          key={item.ageTypeId}
                          className="mr-3 flex flex-col"
                        >
                          <span className="flex items-center">
                            <FontAwesomeIcon
                              icon={iconMapping[iconClass]}
                              className="text-gray-700 w-3 h-3 mr-1"
                            />
                            {item.ageType.label} ({item.count})
                          </span>
                          {prices.length > 0 && (
                            <span className="text-xs text-blue-600 mt-0.5 pl-4">
                              {prices.map(
                                (price, idx) =>
                                  `${idx > 0 ? ", " : ""}${price.toFixed(2)} €`
                              )}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
