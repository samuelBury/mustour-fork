import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import { toast } from "@/components/ui/use-toast";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type PriceData = {
  ageTypeId: string;
  count: number;
  purchasePrice: number;
  sellingPrice: number;
};

export function usePricing(roomTypeId: string, subPeriodId: string) {
  const [selectedCombinationId, setSelectedCombinationId] = useState<
    string | null
  >(null);
  const [priceData, setPriceData] = useState<Record<string, PriceData[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dataInitialized, setDataInitialized] = useState(false);

  // Récupérer les combinaisons compatibles avec ce type de chambre
  const {
    data: combinations,
    error: combinationsError,
    mutate: mutateCombinations,
    isLoading: isLoadingCombinations,
  } = useSWR(
    roomTypeId
      ? `/api/hostings/roomPricing/combinations?roomTypeId=${roomTypeId}`
      : null,
    fetcher
  );

  // Récupérer les prix actuels pour cette chambre et cette période
  const {
    data: currentPrices,
    error: pricesError,
    mutate: mutatePrices,
    isLoading: isLoadingPrices,
  } = useSWR(
    roomTypeId && subPeriodId
      ? `/api/hostings/roomPricing?roomTypeId=${roomTypeId}&subPeriodId=${subPeriodId}`
      : null,
    fetcher
  );

  // Réinitialiser l'état quand la chambre ou la période change
  useEffect(() => {
    setDataInitialized(false);
    setPriceData({});
    setSelectedCombinationId(null);
  }, [roomTypeId, subPeriodId]);

  // Initialiser le formulaire avec les prix existants
  const initializeFormWithExistingPrices = useCallback(() => {
    if (!currentPrices || !combinations) {
      console.log("Données manquantes pour l'initialisation des prix", {
        currentPrices,
        combinations,
      });
      return;
    }

    if (dataInitialized) {
      console.log("Les données sont déjà initialisées");
      return;
    }

    console.log("Initialisation des prix avec", {
      currentPrices,
      combinations,
    });

    const initialData: Record<string, PriceData[]> = {};

    combinations.forEach((combination: any) => {
      // Filtrer les prix pour cette combinaison
      const combinationPrices = currentPrices.filter(
        (price: any) => price.ageTypeCombinationId === combination.id
      );

      console.log(
        "Prix pour la combinaison",
        combination.id,
        combinationPrices
      );

      if (!combinationPrices.length) {
        // Si aucun prix n'existe pour cette combinaison, créer des prix à zéro
        const pricesForCombination: PriceData[] = [];

        combination.ageTypes.forEach((ageTypeItem: any) => {
          const { ageTypeId, count } = ageTypeItem;

          // Pour chaque personne de ce type d'âge dans la combinaison
          for (let i = 0; i < count; i++) {
            pricesForCombination.push({
              ageTypeId,
              count: 1, // Une seule personne par ligne
              purchasePrice: 0,
              sellingPrice: 0,
            });
          }
        });

        initialData[combination.id] = pricesForCombination;
      } else {
        // Organiser les prix existants par type d'âge et position
        const pricesByAgeTypeAndPosition = new Map<string, Map<number, any>>();

        combinationPrices.forEach((price) => {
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
        combination.ageTypes.forEach((ageTypeItem: any) => {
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
            });
          }
        });

        initialData[combination.id] = pricesForCombination;
      }
    });

    console.log("Prix initialisés", initialData);
    setPriceData(initialData);
    setDataInitialized(true);
  }, [currentPrices, combinations, dataInitialized]);

  // Sélectionner une combinaison
  const selectCombination = useCallback(
    (combinationId: string) => {
      if (!combinations) {
        console.warn(
          "Impossible de sélectionner une combinaison: données manquantes"
        );
        return;
      }

      setSelectedCombinationId(combinationId);

      // Si les données de prix n'existent pas encore pour cette combinaison, les initialiser
      if (!priceData[combinationId]) {
        const selectedCombination = combinations.find(
          (c: any) => c.id === combinationId
        );
        if (selectedCombination) {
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
              });
            }
          });

          setPriceData((prev) => ({
            ...prev,
            [combinationId]: newPrices,
          }));
        }
      }
    },
    [combinations, priceData]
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
        position: index,
        ageTypeCombinationId: selectedCombinationId,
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

      await mutatePrices();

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
  }, [selectedCombinationId, subPeriodId, roomTypeId, priceData, mutatePrices]);

  // Réinitialiser le formulaire
  const resetForm = useCallback(() => {
    setSelectedCombinationId(null);
  }, []);

  return {
    combinations,
    combinationsError,
    currentPrices,
    pricesError,
    selectedCombinationId,
    priceData,
    dataInitialized,
    isSubmitting,
    isLoading: isLoadingCombinations || isLoadingPrices || isSubmitting,
    selectCombination,
    updatePrice,
    submitPrices,
    resetForm,
    initializeFormWithExistingPrices,
  };
}
