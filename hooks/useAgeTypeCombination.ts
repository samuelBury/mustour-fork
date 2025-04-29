// src/hooks/useAgeTypeCombination.ts
"use client";

import { useState, useCallback } from "react";
import useSWR from "swr";
import { toast } from "@/components/ui/use-toast";
import { AgeTypeBasic } from "@/types/hosting-age-types";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useAgeTypeCombination(hostingId: string) {
  // États globaux
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAgeTypes, setSelectedAgeTypes] = useState<string[]>([]);
  const [selectedCounts, setSelectedCounts] = useState<Record<string, number>>(
    {}
  );

  // SWR pour récupérer les types d'âge
  const { data: ageTypes, error } = useSWR<AgeTypeBasic[]>(
    hostingId ? `/api/hostings/ageTypes?hostingId=${hostingId}` : null,
    fetcher
  );

  // Ouvre/ferme le formulaire
  const openForm = useCallback(() => setShowForm(true), []);
  const cancelForm = useCallback(() => setShowForm(false), []);

  // Toggle de sélection
  const toggleAgeType = useCallback((id: string) => {
    setSelectedAgeTypes((prev) => {
      const isSelected = prev.includes(id);
      if (isSelected) {
        // déselectionne et supprime le compteur
        setSelectedCounts((c) => {
          const next = { ...c };
          delete next[id];
          return next;
        });
        return prev.filter((x) => x !== id);
      } else {
        // sélectionne et initialise à 1
        setSelectedCounts((c) => ({ ...c, [id]: 1 }));
        return [...prev, id];
      }
    });
  }, []);

  // Change le compteur
  const changeCount = useCallback((id: string, newCount: number) => {
    const count = newCount < 1 ? 1 : newCount;
    setSelectedCounts((c) => ({ ...c, [id]: count }));
  }, []);

  // Soumission
  const submitSelection = useCallback(() => {
    if (selectedAgeTypes.length === 0) {
      toast({
        title: "Sélection requise",
        description: "Veuillez sélectionner au moins un type d'âge.",
        status: "error",
      });
      return;
    }
    setIsLoading(true);
    // Ici, appel API ou traitement...
    const total = Object.values(selectedCounts).reduce((a, b) => a + b, 0);
    toast({
      title: "Sélection réussie",
      description: `Vous avez sélectionné ${selectedAgeTypes.length} type(s) d'âge pour un total de ${total} personnes.`,
      status: "success",
    });
    setIsLoading(false);
    setShowForm(false);
  }, [selectedAgeTypes, selectedCounts]);

  return {
    // données
    ageTypes: ageTypes ?? [],
    error,
    isLoading,
    showForm,
    // commandes
    openForm,
    cancelForm,
    toggleAgeType,
    changeCount,
    submitSelection,
    // états sélection
    selectedAgeTypes,
    selectedCounts,
  };
}
