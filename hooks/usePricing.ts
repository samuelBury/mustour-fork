import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import { toast } from "@/components/ui/use-toast";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type PriceData = {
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
};

export function usePricing(roomTypeId: string, subPeriodId: string) {
  const [selectedCombinationId, setSelectedCombinationId] = useState<
    string | null
  >(null);
  const [priceData, setPriceData] = useState<Record<string, PriceData[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dataInitialized, setDataInitialized] = useState(false);

  // Récupérer les combinaisons compatibles avec ce type de chambre (incluant les prix)
  const {
    data: combinationsAndPrices,
    error: combinationsError,
    mutate: mutateCombinations,
    isLoading: isLoadingCombinations,
  } = useSWR(
    roomTypeId && subPeriodId
      ? `/api/hostings/roomPricing/combinations?roomTypeId=${roomTypeId}&subPeriodId=${subPeriodId}`
      : null,
    fetcher
  );

  const combinations = combinationsAndPrices?.combinations;
  const pricesByCombination = combinationsAndPrices?.pricesByCombination || {};

  // Réinitialiser l'état quand la chambre ou la période change
  useEffect(() => {
    setDataInitialized(false);
    setPriceData({});
    setSelectedCombinationId(null);
  }, [roomTypeId, subPeriodId]);

  // Initialiser le formulaire avec les prix existants
  const initializeFormWithExistingPrices = useCallback(() => {
    if (!combinations) {
      return;
    }

    if (dataInitialized) {
      return;
    }

    // Utiliser pricesByCombination directement s'il est disponible
    if (pricesByCombination) {
      setPriceData(pricesByCombination);
      setDataInitialized(true);

      return;
    }

    // Fallback à l'ancienne méthode si nécessaire
    const initialData = combinations.pricesByCombination;
    setPriceData(initialData || {});
    setDataInitialized(true);
  }, [combinations, pricesByCombination, dataInitialized]);

  // Sélectionner une combinaison
  const selectCombination = useCallback(
    (combinationId: string) => {
      if (!combinations) {
        return;
      }

      setSelectedCombinationId(combinationId);

      // Si les données de prix n'existent pas encore pour cette combinaison, les initialiser
      if (!priceData[combinationId]) {
        const selectedCombination = combinations.find(
          (c: any) => c.id === combinationId
        );

        if (selectedCombination) {
          // Utiliser directement les prix depuis pricesByCombination si disponibles
          if (pricesByCombination && pricesByCombination[combinationId]) {
            setPriceData((prev) => ({
              ...prev,
              [combinationId]: pricesByCombination[combinationId],
            }));
            return;
          }

          // Sinon utiliser la méthode originale
          const combinationPrices = selectedCombination.RoomPrice || [];

          if (combinationPrices.length > 0) {
            // Organiser les prix existants par type d'âge et position
            const pricesByAgeTypeAndPosition = new Map<
              string,
              Map<number, any>
            >();

            combinationPrices.forEach((price: any) => {
              if (!pricesByAgeTypeAndPosition.has(price.ageTypeId)) {
                pricesByAgeTypeAndPosition.set(price.ageTypeId, new Map());
              }
              pricesByAgeTypeAndPosition
                .get(price.ageTypeId)
                ?.set(price.position, price);
            });

            // Créer un tableau de prix en respectant l'ordre des types d'âge et des positions
            const pricesForCombination: PriceData[] = [];

            // Pour chaque type d'âge dans la combinaison
            selectedCombination.ageTypes.forEach((ageTypeItem: any) => {
              const { ageTypeId, count } = ageTypeItem;
              const pricesForAgeType =
                pricesByAgeTypeAndPosition.get(ageTypeId) || new Map();

              // Pour chaque personne de ce type d'âge
              for (let position = 0; position < count; position++) {
                const existingPrice = pricesForAgeType.get(position);

                pricesForCombination.push({
                  ageTypeId,
                  count: 1, // Une seule personne par ligne
                  purchasePrice: existingPrice?.purchasePrice || 0,
                  sellingPrice: existingPrice?.sellingPrice || 0,
                  position,
                  ageType: ageTypeItem.ageType,
                });
              }
            });

            setPriceData((prev) => ({
              ...prev,
              [combinationId]: pricesForCombination,
            }));
          } else {
            // Si pas de prix existants, initialiser avec des valeurs à zéro
            const newPrices: PriceData[] = [];

            selectedCombination.ageTypes.forEach((ageTypeItem: any) => {
              const { ageTypeId, count } = ageTypeItem;

              // Pour chaque personne de ce type dans la combinaison
              for (let i = 0; i < count; i++) {
                newPrices.push({
                  ageTypeId,
                  count: 1,
                  purchasePrice: 0,
                  sellingPrice: 0,
                  position: i,
                  ageType: ageTypeItem.ageType,
                });
              }
            });

            setPriceData((prev) => ({
              ...prev,
              [combinationId]: newPrices,
            }));
          }
        }
      }
    },
    [combinations, priceData, pricesByCombination]
  );

  // Mettre à jour les données de prix
  const updatePrice = useCallback(
    (
      combinationId: string,
      index: number,
      field: "purchasePrice" | "sellingPrice",
      value: number
    ) => {
      if (priceData[combinationId]) {
        const updatedPrices = [...priceData[combinationId]];
        if (updatedPrices[index]) {
          updatedPrices[index] = {
            ...updatedPrices[index],
            [field]: value,
          };

          setPriceData((prev) => ({
            ...prev,
            [combinationId]: updatedPrices,
          }));
        }
      }
    },
    [priceData]
  );

  // Soumettre les prix
  const submitPrices = useCallback(async () => {
    if (!selectedCombinationId || !subPeriodId || !roomTypeId) {
      toast({
        title: "Erreur",
        description: "Données manquantes pour l'enregistrement des prix",
        status: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const selectedPrices = priceData[selectedCombinationId];

      if (!selectedPrices) {
        throw new Error("Aucune donnée de prix à enregistrer");
      }

      const pricesWithPosition = selectedPrices.map((price, index) => ({
        ...price,
        position: price.position !== undefined ? price.position : index,
        ageTypeCombinationId:
          price.ageTypeCombinationId || selectedCombinationId,
        subPeriodId,
        roomTypeId,
      }));

      const response = await fetch("/api/hostings/roomPricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prices: pricesWithPosition,
        }),
      });

      console.log("Réponse de l'API", response);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Erreur lors de l'enregistrement des prix"
        );
      }

      await mutateCombinations();

      toast({
        title: "Succès",
        description: "Les prix ont été enregistrés avec succès",
        status: "success",
      });

      // Réinitialiser la sélection
      setSelectedCombinationId(null);
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement des prix",
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    selectedCombinationId,
    subPeriodId,
    roomTypeId,
    priceData,
    mutateCombinations,
  ]);

  // Réinitialiser le formulaire
  const resetForm = useCallback(() => {
    setSelectedCombinationId(null);
  }, []);

  return {
    combinations,
    combinationsError,
    selectedCombinationId,
    priceData,
    dataInitialized,
    isSubmitting,
    isLoading: isLoadingCombinations || isSubmitting,
    selectCombination,
    updatePrice,
    submitPrices,
    resetForm,
    initializeFormWithExistingPrices,
  };
}
