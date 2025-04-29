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

type CombinationMode = "create" | "edit";

export function useAgeTypeCombination(hostingId: string) {
  // Étape actuelle
  const [currentStep, setCurrentStep] = useState<CombinationStep>(
    CombinationStep.LIST
  );

  // Mode actuel (création ou édition)
  const [mode, setMode] = useState<CombinationMode>("create");

  // ID de la combinaison en cours d'édition
  const [currentCombinationId, setCurrentCombinationId] = useState<
    string | null
  >(null);

  // État pour les sélections
  const [combinationName, setCombinationName] = useState<string>(
    "Nouvelle combinaison"
  );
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
    setMode("create");
    setCurrentCombinationId(null);
    setCombinationName("Nouvelle combinaison");
    setSelectedAgeTypes([]);
    setSelectedAgeTypeDetails([]);
    setSelectedCounts({});
    setSelectedRoomTypeIds([]);
    setCurrentStep(CombinationStep.AGE_TYPE_SELECTION);
  };

  // Valider la sélection des types d'âge et passer à la sélection des chambres
  const submitAgeTypeSelection = (name: string) => {
    if (selectedAgeTypes.length === 0) {
      toast({
        title: "Sélection requise",
        description: "Veuillez sélectionner au moins un type d'âge.",
        status: "error",
      });
      return;
    }

    setCombinationName(name);
    setCurrentStep(CombinationStep.ROOM_TYPE_SELECTION);
  };

  // Gérer la sélection des types de chambres
  const toggleRoomType = (roomTypeId: string) => {
    setSelectedRoomTypeIds((prev) =>
      prev.includes(roomTypeId)
        ? prev.filter((id) => id !== roomTypeId)
        : [...prev, roomTypeId]
    );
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
      const url =
        mode === "edit" && currentCombinationId
          ? `/api/hostings/ageTypeCombinations?id=${currentCombinationId}`
          : "/api/hostings/ageTypeCombinations";

      const method = mode === "edit" ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: combinationName,
          hostingId,
          selectedAgeTypes,
          selectedCounts,
          selectedRoomTypeIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Erreur lors de la ${
              mode === "edit" ? "modification" : "création"
            } de la combinaison`
        );
      }

      // Mettre à jour les données
      await mutateCombinations();

      // Retourner à la liste
      setCurrentStep(CombinationStep.LIST);

      toast({
        title: mode === "edit" ? "Combinaison modifiée" : "Combinaison créée",
        description: `La combinaison a été ${
          mode === "edit" ? "modifiée" : "créée"
        } avec succès.`,
        status: "success",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : `Erreur lors de la ${
                mode === "edit" ? "modification" : "création"
              } de la combinaison`,
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ouvrir le formulaire d'édition d'une combinaison existante
  const editCombination = async (combinationId: string) => {
    setIsSubmitting(true);
    setMode("edit");
    setCurrentCombinationId(combinationId);

    try {
      // Récupérer les détails de la combinaison
      const response = await fetch(
        `/api/hostings/ageTypeCombinations?id=${combinationId}`
      );

      if (!response.ok) {
        throw new Error(
          "Impossible de récupérer les détails de la combinaison"
        );
      }

      const combination = await response.json();

      // Mettre à jour le state avec les valeurs existantes
      setCombinationName(combination.name);

      // Traiter les types d'âge
      const ageTypeIds: string[] = combination.ageTypes.map(
        (item: any) => item.ageTypeId
      );
      setSelectedAgeTypes(ageTypeIds);

      if (ageTypes) {
        const details = ageTypes.filter((type: AgeTypeBasic) =>
          ageTypeIds.includes(type.id)
        );
        setSelectedAgeTypeDetails(details);
      }

      // Traiter les compteurs
      const counts: Record<string, number> = {};
      combination.ageTypes.forEach((item: any) => {
        counts[item.ageTypeId] = item.count;
      });
      setSelectedCounts(counts);

      // Traiter les chambres
      const roomTypeIds = combination.roomTypes.map(
        (item: any) => item.roomTypeId
      );
      setSelectedRoomTypeIds(roomTypeIds);

      // Passer à l'étape de sélection des types d'âge
      setCurrentStep(CombinationStep.AGE_TYPE_SELECTION);
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Erreur lors de la récupération de la combinaison",
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Supprimer une combinaison
  const deleteCombination = async (combinationId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette combinaison ?")) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/hostings/ageTypeCombinations?id=${combinationId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Erreur lors de la suppression de la combinaison"
        );
      }

      await mutateCombinations();

      toast({
        title: "Combinaison supprimée",
        description: "La combinaison a été supprimée avec succès",
        status: "success",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Erreur lors de la suppression de la combinaison",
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
    setMode("create");
    setCurrentCombinationId(null);
    setCombinationName("Nouvelle combinaison");
    setSelectedAgeTypes([]);
    setSelectedAgeTypeDetails([]);
    setSelectedCounts({});
    setSelectedRoomTypeIds([]);
  };

  return {
    // États
    currentStep,
    mode,
    combinationName,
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
    editCombination,
    deleteCombination,
    goBack,
    cancelForm,
  };
}
