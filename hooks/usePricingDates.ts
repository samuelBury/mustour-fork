import { useState, useCallback, useMemo } from 'react';
import type { PricingDate } from '@/types/hostingPricing';

/**
 * Hook personnalisé pour gérer les dates de tarification (achat et allotement)
 * Centralise toute la logique de gestion des dates pour simplifier les composants
 */
export const usePricingDates = (
  mode: 'purchase' | 'allotment',
  initialDates: PricingDate[] = []
) => {
  // État principal pour stocker toutes les dates
  const [dates, setDates] = useState<PricingDate[]>(initialDates);
  
  // ID de la date active
  const [activeDateId, setActiveDateId] = useState<string | null>(null);

  // Date active calculée
  const activeDate = useMemo(
    () => dates.find(d => d.id === activeDateId) || null,
    [dates, activeDateId]
  );

  // Filtrer les dates selon le mode
  const filteredDates = useMemo(
    () => dates.filter(d => d.type === mode),
    [dates, mode]
  );

  /**
   * Ajouter une nouvelle date et l'activer automatiquement
   */
  const addDate = useCallback((date: Date) => {
    const newId = `${mode}_${Date.now()}`;
    const newDate: PricingDate = {
      id: newId,
      date,
      isActive: true,
      hasData: false,
      type: mode,
    };

    setDates(prev => [
      ...prev.map(d => ({ ...d, isActive: false })), // Désactiver les autres
      newDate
    ]);
    setActiveDateId(newId);
    
    return newId;
  }, [mode]);

  /**
   * Mettre à jour une date existante
   */
  const updateDate = useCallback((id: string, date: Date) => {
    setDates(prev => 
      prev.map(d => d.id === id ? { ...d, date } : d)
    );
  }, []);

  /**
   * Supprimer une date et gérer la sélection
   */
  const deleteDate = useCallback((id: string) => {
    setDates(prev => prev.filter(d => d.id !== id));
    
    // Si on supprime la date active, désélectionner
    if (activeDateId === id) {
      setActiveDateId(null);
    }
  }, [activeDateId]);

  /**
   * Sélectionner une date comme active
   */
  const selectDate = useCallback((id: string) => {
    setDates(prev => 
      prev.map(d => ({ ...d, isActive: d.id === id }))
    );
    setActiveDateId(id);
  }, []);

  /**
   * Marquer une date comme ayant des données
   */
  const markDateAsHavingData = useCallback((id: string) => {
    setDates(prev => 
      prev.map(d => d.id === id ? { ...d, hasData: true } : d)
    );
  }, []);

  /**
   * Réinitialiser toutes les dates
   */
  const resetDates = useCallback(() => {
    setDates([]);
    setActiveDateId(null);
  }, []);

  /**
   * Obtenir les dates pour un mode spécifique
   */
  const getDatesForMode = useCallback(
    (targetMode: 'purchase' | 'allotment') => {
      return dates.filter(d => d.type === targetMode);
    },
    [dates]
  );

  /**
   * Vérifier si une date peut être supprimée (avec confirmation si elle a des données)
   */
  const canDeleteDate = useCallback((id: string) => {
    const date = dates.find(d => d.id === id);
    return date ? !date.hasData : true;
  }, [dates]);

  /**
   * Obtenir le nombre de dates avec des données
   */
  const datesWithDataCount = useMemo(
    () => filteredDates.filter(d => d.hasData).length,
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