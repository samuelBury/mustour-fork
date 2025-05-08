// hooks/usePeriodMultiRoomPricing.ts
import { useState, useEffect, useCallback, useMemo } from "react";
import useSWR from "swr";
import type {
  RoomTypeFields,
  PriceItem,
  SavePeriodBulkRoomPricesDto,
} from "@/types/periodMultiRoomPricing";

import type { CombinationWithPricedAgeTypes } from "@/types/ageTypeCombination";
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

  const selectedRoomTypeIdsString = useMemo(
    () => selectedRoomTypeIds.join(","),
    [selectedRoomTypeIds]
  );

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
  } = useSWR<CombinationWithPricedAgeTypes[]>(
    hostingId && periodId
      ? `/api/hostings/ageTypeCombinations?hostingId=${hostingId}&periodId=${periodId}&roomTypeIds=${selectedRoomTypeIdsString}`
      : null,
    fetcher,
    swrOptions
  );

  const isLoadingData = isLoadingRoomTypes || isLoadingCombinations;

  const combinationsByRoomTypeId = useMemo(() => {
    if (!allCombinationsData) return {};
    const map: Record<string, string[]> = {}; // roomTypeId -> [combinationId1, combinationId2]

    allCombinationsData.forEach((combo) => {
      combo.roomTypes?.forEach((rtLink) => {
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

  const commonAgeTypeCombinations =
    useMemo((): CombinationWithPricedAgeTypes[] => {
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
      return allCombinationsData.filter((combo) =>
        commonIds!.includes(combo.id)
      );
    }, [selectedRoomTypeIds, allCombinationsData, combinationsByRoomTypeId]);

  const combinationsForList = useMemo((): CombinationWithPricedAgeTypes[] => {
    return commonAgeTypeCombinations.map((combo) => {
      return {
        ...combo,
      };
    });
  }, [commonAgeTypeCombinations]);

  const availableRoomTypesForSelection = useMemo((): RoomTypeFields[] => {
    if (!allRoomTypesData) return [];
    if (selectedRoomTypeIds.length === 0) return allRoomTypesData;

    if (isLoadingCombinations || !allCombinationsData) {
      return allRoomTypesData;
    }

    const currentCommonCombinationIds = allCombinationsData
      .filter((c) =>
        selectedRoomTypeIds.every((rtId) =>
          c.roomTypes?.some((rtLink) => rtLink.roomTypeId === rtId)
        )
      )
      .map((c) => c.id);

    if (currentCommonCombinationIds.length === 0) {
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
    allCombinationsData,
    combinationsByRoomTypeId,
    isLoadingCombinations,
  ]);

  const handleToggleRoomTypeSelection = useCallback((roomTypeId: string) => {
    setSelectedRoomTypeIds((prevSelected) => {
      const newSelected = prevSelected.includes(roomTypeId)
        ? prevSelected.filter((id) => id !== roomTypeId)
        : [...prevSelected, roomTypeId];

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
      console.warn("Veuillez sélectionner au moins un type de chambre");
    }
  };

  const goBackToSelectRooms = () => {
    setCurrentStep(PricingStep.SelectRooms);
    setSelectedCombinationId(null);
  };

  const handleSelectCombination = useCallback(
    (combinationId: string) => {
      setSelectedCombinationId(combinationId);
      const combination = allCombinationsData?.find(
        (c) => c.id === combinationId
      );
      if (!combination) {
        console.error("Selected combination not found");
        return;
      }

      const initialPrices: PriceItem[] = combination.ageTypes.map(
        (atLink, index) => ({
          ageTypeCombinationId: combinationId,
          ageTypeId: atLink.ageTypeId,
          position: index,
          count: atLink.count,
          purchasePrice: atLink.determinedPurchasePrice,
          sellingPrice: atLink.determinedSellingPrice,
          ageType: atLink.ageType
            ? {
                id: atLink.ageType.id,
                label: atLink.ageType.label,
                iconClass: atLink.ageType.iconClass,
                outsideParentRoom: atLink.ageType.outsideParentRoom,
              }
            : { label: "Age type non trouvé" },
        })
      );
      setCurrentPriceItems(initialPrices);
      setIsPricingModalOpen(true);
    },
    [allCombinationsData]
  );

  const closePricingModal = useCallback(() => {
    setIsPricingModalOpen(false);
    // setCurrentPriceItems([]);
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
    isLoadingRoomTypes,
    isLoadingCombinations,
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
