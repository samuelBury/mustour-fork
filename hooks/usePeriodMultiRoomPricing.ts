// hooks/usePeriodMultiRoomPricing.ts
import { useState, useEffect, useCallback, useMemo } from "react";
import useSWR from "swr";
import type {
  PriceItem,
  SavePeriodBulkRoomPricesDto,
  FrontendCombination,
} from "@/types/periodMultiRoomPricing";
import type { CombinationWithPricedAgeTypes } from "@/types/ageTypeCombination";
import { toast } from "@/components/ui/use-toast";
import { fetcher } from "@/utils/request";

const swrOptions = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  errorRetryCount: 0,
};

export enum PricingStep {
  SelectRooms = 1,
  SelectCombination = 2,
}

interface UsePeriodMultiRoomPricingProps {
  hostingId: string;
  periodId: string;
}

// ce que renvoie le back
interface PeriodRoomPricing {
  roomId: string;
  roomName: string;
  combinations: Array<{
    combinationId: string;
    combinationName: string;
    ageTypes: Array<{
      id: string;
      ageTypeId: string;
      count: number;
      label: string;
      purchasePrice: number | null;
      sellingPrice: number | null;
    }>;
  }>;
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

  // SWR pour récupérer le JSON complet
  const {
    data: pricesByPeriod,
    error: combinationsError,
    isLoading: isLoadingData,
  } = useSWR<PeriodRoomPricing[]>(
    hostingId && periodId
      ? `/api/hostings/ageTypeCombinations?hostingId=${hostingId}&periodId=${periodId}`
      : null,
    fetcher,
    swrOptions
  );

  console.log("pricesByPeriod", pricesByPeriod);

  // SWR pour récupérer les roomTypes
  const {
    data: roomTypes,
    error: roomTypesError,
    isLoading: isLoadingRoomTypes,
  } = useSWR<Array<{ id: string; name: string }>>(
    hostingId ? `/api/hosting/roomTypes?hostingId=${hostingId}` : null,
    fetcher,
    swrOptions
  );

  // reconstitue CombinationWithPricedAgeTypes[]
  const allCombinationsData = useMemo<FrontendCombination[]>(() => {
    if (!pricesByPeriod) return [];
    const map = new Map<string, FrontendCombination>();
    pricesByPeriod.forEach((room) => {
      room?.combinations?.forEach((combo) => {
        const mappedAgeTypes = combo.ageTypes.map((at) => ({
          ageTypeId: at.ageTypeId,
          count: at.count,
          determinedPurchasePrice: at.purchasePrice,
          determinedSellingPrice: at.sellingPrice,
          ageType: { id: at.ageTypeId, label: at.label },
        }));
        if (!map.has(combo.combinationId)) {
          map.set(combo.combinationId, {
            id: combo.combinationId,
            name: combo.combinationName,
            ageTypes: mappedAgeTypes,
            roomTypes: [{ roomTypeId: room.roomId }],
          });
        } else {
          map
            .get(combo.combinationId)!
            .roomTypes.push({ roomTypeId: room.roomId });
        }
      });
    });
    return Array.from(map.values());
  }, [pricesByPeriod]);

  // map roomTypeId -> liste de combinationId
  const combinationsByRoomTypeId = useMemo<Record<string, string[]>>(() => {
    const out: Record<string, string[]> = {};
    allCombinationsData.forEach((combo) => {
      combo.roomTypes.forEach((rt) => {
        out[rt.roomTypeId] = out[rt.roomTypeId] || [];
        if (!out[rt.roomTypeId].includes(combo.id)) {
          out[rt.roomTypeId].push(combo.id);
        }
      });
    });
    return out;
  }, [allCombinationsData]);

  console.log("allCombinationsData", allCombinationsData);

  // filtrer les combinaisons communes aux rooms sélectionnées
  const commonCombinations = useMemo(() => {
    if (selectedRoomTypeIds.length === 0)
      return [] as CombinationWithPricedAgeTypes[];
    let commonIds: string[] | null = null;
    selectedRoomTypeIds.forEach((rtId) => {
      const list = combinationsByRoomTypeId[rtId] || [];
      commonIds =
        commonIds === null
          ? [...list]
          : commonIds.filter((id) => list.includes(id));
    });
    return commonIds
      ? allCombinationsData.filter((c) => commonIds!.includes(c.id))
      : [];
  }, [selectedRoomTypeIds, combinationsByRoomTypeId, allCombinationsData]);

  // étape 1 : quels roomTypes afficher
  const availableRoomTypesForSelection = useMemo(() => {
    if (selectedRoomTypeIds.length === 0) return roomTypes;
    const commonIds = commonCombinations.map(
      (c: CombinationWithPricedAgeTypes) => c.id
    );
    return roomTypes.filter(
      (rt) =>
        selectedRoomTypeIds.includes(rt.id) ||
        (combinationsByRoomTypeId[rt.id] || []).some((cid) =>
          commonIds.includes(cid)
        )
    );
  }, [
    roomTypes,
    selectedRoomTypeIds,
    combinationsByRoomTypeId,
    commonCombinations,
  ]);

  // Handlers multi-step
  const handleToggleRoomTypeSelection = useCallback(
    (rtId: string) => {
      setSelectedRoomTypeIds((prev) => {
        const next = prev.includes(rtId)
          ? prev.filter((x) => x !== rtId)
          : [...prev, rtId];
        setSelectedCombinationId(null);
        return next;
      });
    },
    [selectedRoomTypeIds]
  );

  useEffect(() => {
    if (
      currentStep === PricingStep.SelectCombination &&
      selectedRoomTypeIds.length === 0
    ) {
      setCurrentStep(PricingStep.SelectRooms);
      setSelectedCombinationId(null);
    }
  }, [selectedRoomTypeIds, currentStep]);

  const proceedToSelectCombination = () =>
    selectedRoomTypeIds.length > 0 &&
    setCurrentStep(PricingStep.SelectCombination);

  const goBackToSelectRooms = () => {
    setCurrentStep(PricingStep.SelectRooms);
    setSelectedCombinationId(null);
  };

  const handleSelectCombination = (combinationId: string) => {
    setSelectedCombinationId(combinationId);
    const filtered = pricesByPeriod
      .filter((room) => selectedRoomTypeIds.includes(room.roomId))
      .flatMap((room) =>
        room.combinations.filter(
          (combo) => combo.combinationId === combinationId
        )
      );

    // Vérifier que tous les éléments ont les mêmes prix pour chaque ageType
    if (filtered.length > 1) {
      const firstItem = filtered[0];
      const hasDifferentPrices = filtered.slice(1).some((item) => {
        return item.ageTypes.some((ageType, index) => {
          const referenceAgeType = firstItem.ageTypes[index];
          return (
            ageType.purchasePrice !== referenceAgeType.purchasePrice ||
            ageType.sellingPrice !== referenceAgeType.sellingPrice
          );
        });
      });

      if (hasDifferentPrices) {
        setCurrentPriceItems(
          filtered[0].ageTypes.map((at, idx) => ({
            id: at.id,
            ageTypeCombinationId: combinationId,
            ageTypeId: at.ageTypeId,
            position: idx,
            count: 1,
            purchasePrice: 0,
            sellingPrice: 0,
            ageType: { id: at.ageTypeId, label: at.label },
          }))
        );
        setIsPricingModalOpen(true);
      } else {
        setCurrentPriceItems(
          filtered[0].ageTypes.map((at, idx) => ({
            id: at.id,
            ageTypeCombinationId: combinationId,
            ageTypeId: at.ageTypeId,
            position: idx,
            count: 1,
            purchasePrice: at.purchasePrice,
            sellingPrice: at.sellingPrice,
            ageType: { id: at.ageTypeId, label: at.label },
          }))
        );
        setIsPricingModalOpen(true);
      }
      return;
    }
    setCurrentPriceItems(
      filtered[0].ageTypes.map((at, idx) => ({
        id: at.id,
        ageTypeCombinationId: combinationId,
        ageTypeId: at.ageTypeId,
        position: idx,
        count: 1,
        purchasePrice: at.purchasePrice,
        sellingPrice: at.sellingPrice,
        ageType: { id: at.ageTypeId, label: at.label },
      }))
    );
    setIsPricingModalOpen(true);
  };

  const closePricingModal = useCallback(() => setIsPricingModalOpen(false), []);
  const handleUpdatePriceInModal = useCallback(
    (
      combId: string,
      idx: number,
      field: "purchasePrice" | "sellingPrice",
      val: number
    ) =>
      setCurrentPriceItems((prev) =>
        prev.map((it, i) =>
          i === idx && it.ageTypeCombinationId === combId
            ? { ...it, [field]: val }
            : it
        )
      ),
    []
  );

  const handleSubmitPricesFromModal = useCallback(async () => {
    if (!selectedCombinationId) return;
    setIsSubmitting(true);
    const dto: SavePeriodBulkRoomPricesDto = {
      periodId,
      roomTypeIds: selectedRoomTypeIds,
      ageTypeCombinationId: selectedCombinationId,
      prices: currentPriceItems,
    };

    try {
      const res = await fetch("/api/hostings/roomPricing/multiple-pricing", {
        method: "POST",
        body: JSON.stringify(dto),
      });
      toast({ title: res.ok ? "Prix enregistrés" : "Erreur enregistrement" });
    } catch {
      toast({ title: "Erreur réseau" });
    } finally {
      setIsSubmitting(false);
    }
  }, [periodId, selectedRoomTypeIds, selectedCombinationId, currentPriceItems]);

  return {
    currentStep,
    allRoomTypes: roomTypes,
    availableRoomTypesForSelection,
    combinationsForList: commonCombinations,
    selectedRoomTypeIds,
    selectedCombinationId,
    isLoadingData,
    isSubmitting,
    isPricingModalOpen, // <- attention, on l'exporte bien ici
    errors: { combinationsError },
    handleToggleRoomTypeSelection,
    proceedToSelectCombination,
    goBackToSelectRooms,
    currentPriceItems,
    handleSelectCombination,
    closePricingModal,
    handleUpdatePriceInModal,
    handleSubmitPricesFromModal,
  };
}
