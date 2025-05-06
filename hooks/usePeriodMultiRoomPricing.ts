// hooks/usePeriodMultiRoomPricing.ts
import { useState, useEffect, useCallback, useMemo } from "react";
import useSWR from "swr";
import type {
  RoomTypeFields,
  PriceItem,
  SavePeriodBulkRoomPricesDto,
} from "@/types/periodMultiRoomPricing";

import { CombinationWithDetails } from "@/types/ageTypeCombination";
import { toast } from "@/components/ui/use-toast";
import { fetcher } from "@/utils/request";

const swrOptions = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  errorRetryCount: 0, // Important !
};

export enum PricingStep {
  SelectRooms = 1,
  SelectCombination = 2,
  // DefinePrices is handled by the modal
}

interface UsePeriodMultiRoomPricingProps {
  hostingId: string;
  periodId: string;
}

export function usePeriodMultiRoomPricing({
  hostingId,
  periodId,
}: UsePeriodMultiRoomPricingProps) {
  const [currentStep, setCurrentStep] = useState<PricingStep>(
    PricingStep.SelectRooms
  );
  const [selectedRoomTypeIds, setSelectedRoomTypeIds] = useState<string[]>([]);
  const [selectedCombinationId, setSelectedCombinationId] = useState<
    string | null
  >(null);
  const [currentPriceItems, setCurrentPriceItems] = useState<PriceItem[]>([]);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data Fetching
  const {
    data: allRoomTypesData,
    error: roomTypesError,
    isLoading: isLoadingRoomTypes,
  } = useSWR<RoomTypeFields[]>(
    hostingId ? `/api/hostings/roomType?hostingId=${hostingId}` : null, // Votre URL corrigée
    fetcher,
    swrOptions
  );
  const {
    data: allCombinationsData,
    error: combinationsError,
    isLoading: isLoadingCombinations,
  } = useSWR<CombinationWithDetails[]>(
    hostingId
      ? `/api/hostings/ageTypeCombinations?hostingId=${hostingId}`
      : null, // Placeholder
    fetcher,
    swrOptions
  );

  const isLoadingData = isLoadingRoomTypes || isLoadingCombinations;

  const combinationsByRoomTypeId = useMemo(() => {
    if (!allCombinationsData) return {};
    const map: Record<string, string[]> = {}; // roomTypeId -> [combinationId1, combinationId2]

    allCombinationsData.forEach((combo) => {
      combo.roomTypes?.forEach((rtLink) => {
        // rtLink.roomTypeId est la clé, combo.id est la valeur à ajouter au tableau
        // rtLink.roomType.id est l'ID de la chambre si la structure est { roomType: { id: '...' } }
        // Adaptez en fonction de la structure exacte de rtLink
        const actualRoomTypeId = rtLink.roomTypeId;
        if (actualRoomTypeId) {
          if (!map[actualRoomTypeId]) {
            map[actualRoomTypeId] = [];
          }
          if (!map[actualRoomTypeId].includes(combo.id)) {
            map[actualRoomTypeId].push(combo.id);
          }
        }
      });
    });
    return map;
  }, [allCombinationsData]);

  const commonAgeTypeCombinations = useMemo((): CombinationWithDetails[] => {
    // ... (logique existante, inchangée)
    if (selectedRoomTypeIds.length === 0 || !allCombinationsData) {
      return [];
    }
    let commonIds: string[] | null = null;
    for (const roomTypeId of selectedRoomTypeIds) {
      const roomCombinations = combinationsByRoomTypeId[roomTypeId] || [];
      if (commonIds === null) {
        commonIds = [...roomCombinations];
      } else {
        commonIds = commonIds.filter((id) => roomCombinations.includes(id));
      }
      if (commonIds.length === 0) break;
    }
    if (!commonIds || commonIds.length === 0) return [];
    return allCombinationsData.filter((combo) => commonIds!.includes(combo.id));
  }, [selectedRoomTypeIds, allCombinationsData, combinationsByRoomTypeId]);

  // Adapter commonAgeTypeCombinations pour CombinationList.tsx
  // CombinationList attend CombinationWithDetails[]
  const combinationsForList = useMemo((): CombinationWithDetails[] => {
    return commonAgeTypeCombinations.map((combo) => {
      return {
        ...combo,
      };
    });
  }, [commonAgeTypeCombinations]);

  const availableRoomTypesForSelection = useMemo((): RoomTypeFields[] => {
    // ... (logique existante, inchangée)
    if (!allRoomTypesData) return [];
    if (selectedRoomTypeIds.length === 0) return allRoomTypesData;
    const currentCommonCombinationIds = commonAgeTypeCombinations.map(
      (c) => c.id
    );
    if (
      selectedRoomTypeIds.length > 0 &&
      currentCommonCombinationIds.length === 0
    ) {
      return allRoomTypesData.filter((rt) =>
        selectedRoomTypeIds.includes(rt.id)
      );
    }
    return allRoomTypesData.filter((rt) => {
      if (selectedRoomTypeIds.includes(rt.id)) return true;
      const roomCombinations = combinationsByRoomTypeId[rt.id] || [];
      return roomCombinations.some((comboId) =>
        currentCommonCombinationIds.includes(comboId)
      );
    });
  }, [
    allRoomTypesData,
    selectedRoomTypeIds,
    commonAgeTypeCombinations,
    combinationsByRoomTypeId,
  ]);

  const handleToggleRoomTypeSelection = useCallback((roomTypeId: string) => {
    setSelectedRoomTypeIds((prevSelected) => {
      const newSelected = prevSelected.includes(roomTypeId)
        ? prevSelected.filter((id) => id !== roomTypeId)
        : [...prevSelected, roomTypeId];

      // Si les sélections changent, réinitialiser la combinaison sélectionnée car les options peuvent changer
      setSelectedCombinationId(null);
      return newSelected;
    });
  }, []);

  useEffect(() => {
    if (
      currentStep === PricingStep.SelectCombination &&
      selectedRoomTypeIds.length === 0
    ) {
      setCurrentStep(PricingStep.SelectRooms);
      setSelectedCombinationId(null);
    }
  }, [selectedRoomTypeIds, currentStep]);

  const proceedToSelectCombination = () => {
    if (selectedRoomTypeIds.length > 0) {
      setCurrentStep(PricingStep.SelectCombination);
    } else {
      // Afficher une erreur/toast: "Veuillez sélectionner au moins un type de chambre"
      console.warn("Veuillez sélectionner au moins un type de chambre");
    }
  };

  const goBackToSelectRooms = () => {
    setCurrentStep(PricingStep.SelectRooms);
    setSelectedCombinationId(null); // Réinitialiser la combinaison en retournant en arrière
  };

  const handleSelectCombination = useCallback(
    (combinationId: string) => {
      setSelectedCombinationId(combinationId);
      // Ouvrir directement la modale après sélection de la combinaison
      const combination = allCombinationsData?.find(
        (c) => c.id === combinationId
      );
      if (!combination) {
        console.error("Selected combination not found");
        return;
      }

      const initialPrices: PriceItem[] = combination.ageTypes.map(
        (atc, index) => ({
          ageTypeCombinationId: combinationId,
          ageTypeId: atc.ageTypeId,
          position: index,
          count: atc.count,
          purchasePrice: 0,
          sellingPrice: 0,
          ageType: atc.ageType
            ? {
                id: atc.ageType.id,
                label: atc.ageType.label,
                iconClass: atc.ageType.iconClass,
                outsideParentRoom: atc.ageType.outsideParentRoom,
              }
            : { label: "Unknown Age Type" },
        })
      );
      setCurrentPriceItems(initialPrices);
      setIsPricingModalOpen(true);
    },
    [allCombinationsData]
  );

  const closePricingModal = useCallback(() => {
    setIsPricingModalOpen(false);
    setCurrentPriceItems([]);
  }, []);

  const handleUpdatePriceInModal = useCallback(
    (
      combinationId: string,
      index: number,
      field: "purchasePrice" | "sellingPrice",
      value: number
    ) => {
      setCurrentPriceItems((prev) =>
        prev.map((item, i) =>
          // on vérifie à la fois l'index et l'id de combinaison au besoin
          i === index && item.ageTypeCombinationId === combinationId
            ? { ...item, [field]: value }
            : item
        )
      );
    },
    []
  );
  const handleSubmitPricesFromModal = useCallback(async () => {
    setIsSubmitting(true);
    const savePricesInput: SavePeriodBulkRoomPricesDto = {
      periodId,
      roomTypeIds: selectedRoomTypeIds,
      ageTypeCombinationId: selectedCombinationId,
      prices: currentPriceItems,
    };

    try {
      const response = await fetch(
        "/api/hostings/roomPricing/multiple-pricing",
        {
          method: "POST",
          body: JSON.stringify(savePricesInput),
        }
      );

      if (response.ok) {
        toast({
          title: "Prix enregistrés avec succès",
          description: "Les prix ont été enregistrés avec succès",
        });
      } else {
        toast({
          title: "Erreur lors de l'enregistrement des prix",
          description:
            "Une erreur est survenue lors de l'enregistrement des prix",
        });
      }
    } catch (error) {
      toast({
        title: "Une erreur est survenue",
        description:
          "Une erreur est survenue lors de l'enregistrement des prix",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [currentPriceItems, selectedRoomTypeIds, selectedCombinationId, periodId]);

  return {
    currentStep,
    allRoomTypes: allRoomTypesData || [],
    availableRoomTypesForSelection,
    combinationsForList,
    selectedRoomTypeIds,
    selectedCombinationId,
    currentPriceItems,
    isPricingModalOpen,
    isLoadingData,
    isSubmitting,
    errors: {
      roomTypesError,
      combinationsError,
    },
    handleToggleRoomTypeSelection,
    proceedToSelectCombination,
    goBackToSelectRooms,
    handleSelectCombination, // Passé à CombinationList
    // openPricingModal, // Remplacé par handleSelectCombination qui ouvre aussi la modale
    closePricingModal,
    handleUpdatePriceInModal,
    handleSubmitPricesFromModal,
    // setSelectedCombinationId, // Géré par handleSelectCombination
  };
}
