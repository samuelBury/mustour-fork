// src/hooks/useAgeTypeCombination.ts
"use client";

import { useState } from "react";
import useSWR from "swr";
import { AgeTypeBasic } from "@/types/hosting-age-types";
import { RoomTypeFormData } from "@/types/hosting";
import { toast } from "@/components/ui/use-toast";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export enum CombinationStep {
  LIST = "list",
  AGE_TYPE_SELECTION = "ageTypeSelection",
  ROOM_TYPE_SELECTION = "roomTypeSelection",
}

export function useAgeTypeCombination(hostingId: string) {
  // Étape actuelle
  const [currentStep, setCurrentStep] = useState<CombinationStep>(
    CombinationStep.LIST
  );

  // État pour les sélections
  const [selectedAgeTypes, setSelectedAgeTypes] = useState<string[]>([]);
  const [selectedAgeTypeDetails, setSelectedAgeTypeDetails] = useState<
    AgeTypeBasic[]
  >([]);
  const [selectedCounts, setSelectedCounts] = useState<Record<string, number>>(
    {}
  );
  const [selectedRoomTypeIds, setSelectedRoomTypeIds] = useState<string[]>([]);

  // État pour le chargement
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Récupérer les types d'âge associés à l'hébergement
  const {
    data: ageTypes,
    error: ageTypesError,
    mutate: mutateAgeTypes,
  } = useSWR(
    hostingId ? `/api/hostings/ageTypes?hostingId=${hostingId}` : null,
    fetcher
  );

  // Récupérer les types de chambres associés à l'hébergement
  const {
    data: roomTypes,
    error: roomTypesError,
    mutate: mutateRoomTypes,
  } = useSWR(
    hostingId ? `/api/hostings/roomType?hostingId=${hostingId}` : null,
    fetcher
  );

  // Récupérer les combinaisons existantes pour cet hébergement
  const {
    data: combinations,
    error: combinationsError,
    mutate: mutateCombinations,
  } = useSWR(
    hostingId
      ? `/api/hostings/ageTypeCombinations?hostingId=${hostingId}`
      : null,
    fetcher
  );

  // Gestion de la sélection des types d'âge
  const toggleAgeType = (ageTypeId: string) => {
    setSelectedAgeTypes((prev) =>
      prev.includes(ageTypeId)
        ? prev.filter((id) => id !== ageTypeId)
        : [...prev, ageTypeId]
    );

    // Si on désélectionne un type d'âge, on réinitialise son compteur
    if (selectedAgeTypes.includes(ageTypeId)) {
      setSelectedCounts((prev) => {
        const newCounts = { ...prev };
        delete newCounts[ageTypeId];
        return newCounts;
      });
    } else {
      // Initialiser le compteur à 1 lors de la sélection
      setSelectedCounts((prev) => ({
        ...prev,
        [ageTypeId]: 1,
      }));
    }

    // Mettre à jour les détails des types d'âge sélectionnés
    if (ageTypes) {
      const updatedAgeTypeIds = selectedAgeTypes.includes(ageTypeId)
        ? selectedAgeTypes.filter((id) => id !== ageTypeId)
        : [...selectedAgeTypes, ageTypeId];

      const details = ageTypes.filter((type: AgeTypeBasic) =>
        updatedAgeTypeIds.includes(type.id)
      );

      setSelectedAgeTypeDetails(details);
    }
  };

  // Gestion du changement de quantité
  const changeCount = (ageTypeId: string, count: number) => {
    if (count < 1) count = 1;
    setSelectedCounts((prev) => ({
      ...prev,
      [ageTypeId]: count,
    }));
  };

  // Ouvrir le formulaire de sélection de types d'âge
  const openAgeTypeSelectionForm = () => {
    setSelectedAgeTypes([]);
    setSelectedAgeTypeDetails([]);
    setSelectedCounts({});
    setSelectedRoomTypeIds([]);
    setCurrentStep(CombinationStep.AGE_TYPE_SELECTION);
  };

  // Valider la sélection des types d'âge et passer à la sélection des chambres
  const submitAgeTypeSelection = () => {
    if (selectedAgeTypes.length === 0) {
      toast({
        title: "Sélection requise",
        description: "Veuillez sélectionner au moins un type d'âge.",
        status: "error",
      });
      return;
    }

    setCurrentStep(CombinationStep.ROOM_TYPE_SELECTION);
  };

  // Gérer la sélection des types de chambres
  const toggleRoomType = (roomTypeId: string) => {
    console.log("roomTypeId", roomTypeId);
    if (selectedRoomTypeIds.includes(roomTypeId)) {
      setSelectedRoomTypeIds(
        selectedRoomTypeIds.filter((id) => id !== roomTypeId)
      );
    } else {
      setSelectedRoomTypeIds([...selectedRoomTypeIds, roomTypeId]);
    }
  };

  // Soumettre la combinaison complète
  const submitCombination = async () => {
    if (selectedRoomTypeIds.length === 0) {
      toast({
        title: "Sélection requise",
        description: "Veuillez sélectionner au moins un type de chambre.",
        status: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/hostings/ageTypeCombinations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Nouvelle combinaison", // Possibilité d'ajouter un champ pour le nom
          hostingId,
          selectedAgeTypes,
          selectedCounts,
          selectedRoomTypeIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Erreur lors de la création de la combinaison"
        );
      }

      // Mettre à jour les données
      await mutateCombinations();

      // Retourner à la liste
      setCurrentStep(CombinationStep.LIST);

      toast({
        title: "Combinaison créée",
        description: "La combinaison a été créée avec succès.",
        status: "success",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Erreur lors de la création de la combinaison",
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Retourner à l'étape précédente
  const goBack = () => {
    if (currentStep === CombinationStep.ROOM_TYPE_SELECTION) {
      setCurrentStep(CombinationStep.AGE_TYPE_SELECTION);
    } else {
      setCurrentStep(CombinationStep.LIST);
    }
  };

  // Annuler et retourner à la liste
  const cancelForm = () => {
    setCurrentStep(CombinationStep.LIST);
    setSelectedAgeTypes([]);
    setSelectedAgeTypeDetails([]);
    setSelectedCounts({});
    setSelectedRoomTypeIds([]);
  };

  return {
    // États
    currentStep,
    selectedAgeTypes,
    selectedAgeTypeDetails,
    selectedCounts,
    selectedRoomTypeIds,
    isSubmitting,
    isLoading: !ageTypes || !roomTypes || isSubmitting,

    // Données
    ageTypes,
    roomTypes,
    combinations,
    ageTypesError,
    roomTypesError,
    combinationsError,

    // Actions
    openAgeTypeSelectionForm,
    toggleAgeType,
    changeCount,
    submitAgeTypeSelection,
    toggleRoomType,
    submitCombination,
    goBack,
    cancelForm,
  };
}
