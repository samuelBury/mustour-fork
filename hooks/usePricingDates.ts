import { useState, useCallback, useMemo, useRef } from "react";
import type { PricingDate } from "@/types/hostingPricing";

/**
 * Hook personnalisé pour gérer les dates de tarification (achat et allotement)
 * Centralise toute la logique de gestion des dates pour simplifier les composants
 */
export const usePricingDates = (
  mode: "purchase" | "allotment",
  externalDates: PricingDate[] = []
) => {
  // État principal pour stocker toutes les dates (locales + externes)
  const [localDates, setLocalDates] = useState<PricingDate[]>([]);
  
  // Compteur pour garantir des IDs uniques
  const idCounter = useRef(0);

  // Fusionner les dates externes (de la DB) et locales (créées dans le composant)
  const dates = useMemo(() => {
    const allDates = [...externalDates, ...localDates];
    // Dédupliquer par ID si nécessaire
    const uniqueDates = allDates.filter(
      (date, index, self) => index === self.findIndex((d) => d.id === date.id)
    );
    return uniqueDates;
  }, [externalDates, localDates]);

  // ID de la date active
  const [activeDateId, setActiveDateId] = useState<string | null>(null);

  // Date active calculée
  const activeDate = useMemo(
    () => dates.find((d) => d.id === activeDateId) || null,
    [dates, activeDateId]
  );

  // Filtrer les dates selon le mode
  const filteredDates = useMemo(
    () => dates.filter((d) => d.type === mode),
    [dates, mode]
  );

  /**
   * Ajouter une nouvelle date et l'activer automatiquement
   */
  const addDate = useCallback(
    (date: Date) => {
      idCounter.current += 1;
      const newId = `${mode}_${Date.now()}_${idCounter.current}`;
      const newDate: PricingDate = {
        id: newId,
        date,
        isActive: false, // Par défaut non active
        hasData: false,
        type: mode,
      };

      setLocalDates((prev) => {
        // Désactiver toutes les autres dates locales du même mode
        const updatedPrev = prev.map((d) => 
          d.type === mode ? { ...d, isActive: false } : d
        );
        return [...updatedPrev, newDate];
      });
      setActiveDateId(newId); // Activer automatiquement la nouvelle date

      return newId;
    },
    [mode]
  );

  /**
   * Mettre à jour une date existante
   */
  const updateDate = useCallback((id: string, date: Date) => {
    // Vérifier si c'est une date externe
    const isExternal = externalDates.some((d) => d.id === id);
    
    if (!isExternal) {
      // Mettre à jour uniquement si c'est une date locale
      setLocalDates((prev) =>
        prev.map((d) => (d.id === id ? { ...d, date } : d))
      );
    }
    // Pour les dates externes, on ne peut pas les modifier directement
    // Il faudrait faire un appel API
  }, [externalDates]);

  /**
   * Supprimer une date et gérer la sélection
   */
  const deleteDate = useCallback(
    (id: string) => {
      // Vérifier si c'est une date locale
      const isLocal = localDates.some((d) => d.id === id);
      
      if (isLocal) {
        setLocalDates((prev) => prev.filter((d) => d.id !== id));
      }
      // Pour les dates externes, on ne peut pas les supprimer directement
      // Il faudrait faire un appel API

      // Si on supprime la date active, désélectionner
      if (activeDateId === id) {
        setActiveDateId(null);
      }
    },
    [activeDateId, localDates]
  );

  /**
   * Sélectionner une date comme active
   */
  const selectDate = useCallback((id: string) => {
    setActiveDateId(id);
  }, []);

  /**
   * Marquer une date comme ayant des données
   */
  const markDateAsHavingData = useCallback((id: string) => {
    // Vérifier si c'est une date locale
    const isLocal = localDates.some((d) => d.id === id);
    
    if (isLocal) {
      setLocalDates((prev) =>
        prev.map((d) => (d.id === id ? { ...d, hasData: true } : d))
      );
    }
    // Pour les dates externes, on ne peut pas les modifier directement
    // Il faudrait faire un appel API pour persister le changement
  }, [localDates]);

  /**
   * Réinitialiser toutes les dates
   */
  const resetDates = useCallback(() => {
    setLocalDates([]);
    setActiveDateId(null);
  }, []);

  /**
   * Obtenir les dates pour un mode spécifique
   */
  const getDatesForMode = useCallback(
    (targetMode: "purchase" | "allotment") => {
      return dates.filter((d) => d.type === targetMode);
    },
    [dates]
  );

  /**
   * Vérifier si une date peut être supprimée (avec confirmation si elle a des données)
   */
  const canDeleteDate = useCallback(
    (id: string) => {
      const date = dates.find((d) => d.id === id);
      return date ? !date.hasData : true;
    },
    [dates]
  );

  /**
   * Obtenir le nombre de dates avec des données
   */
  const datesWithDataCount = useMemo(
    () => filteredDates.filter((d) => d.hasData).length,
    [filteredDates]
  );

  return {
    // État
    dates: filteredDates,
    activeDate,
    activeDateId,
    datesWithDataCount,

    // Actions
    addDate,
    updateDate,
    deleteDate,
    selectDate,
    markDateAsHavingData,
    resetDates,

    // Utilitaires
    getDatesForMode,
    canDeleteDate,

    // Helpers pour les composants
    hasActiveDateWithData: activeDate?.hasData || false,
    hasAnyDate: filteredDates.length > 0,
  };
};

/**
 * Type pour les props du hook
 */
export type UsePricingDatesReturn = ReturnType<typeof usePricingDates>;
