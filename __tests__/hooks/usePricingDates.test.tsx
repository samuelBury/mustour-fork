import { renderHook, act } from '@testing-library/react';
import { usePricingDates } from '@/hooks/usePricingDates';
import type { PricingDate } from '@/types/hostingPricing';

describe('usePricingDates', () => {
  // Helper pour créer une date de test
  const createTestDate = (id: string, type: 'purchase' | 'allotment', hasData = false): PricingDate => ({
    id,
    date: new Date('2025-09-15'),
    isActive: false,
    hasData,
    type,
  });

  describe('Initialisation', () => {
    it('devrait initialiser avec un tableau vide par défaut', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      expect(result.current.dates).toEqual([]);
      expect(result.current.activeDate).toBeNull();
      expect(result.current.activeDateId).toBeNull();
      expect(result.current.hasAnyDate).toBe(false);
    });

    it('devrait initialiser avec les dates fournies', () => {
      const initialDates = [
        createTestDate('1', 'purchase'),
        createTestDate('2', 'purchase'),
      ];
      
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      expect(result.current.dates).toHaveLength(2);
      expect(result.current.dates[0].id).toBe('1');
    });

    it('devrait filtrer les dates selon le mode', () => {
      const initialDates = [
        createTestDate('1', 'purchase'),
        createTestDate('2', 'allotment'),
        createTestDate('3', 'purchase'),
      ];
      
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      expect(result.current.dates).toHaveLength(2);
      expect(result.current.dates.every(d => d.type === 'purchase')).toBe(true);
    });
  });

  describe('Ajout de date', () => {
    it('devrait ajouter une nouvelle date et l\'activer automatiquement', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      const testDate = new Date('2025-09-15');
      
      act(() => {
        result.current.addDate(testDate);
      });
      
      expect(result.current.dates).toHaveLength(1);
      expect(result.current.dates[0].date).toEqual(testDate);
      expect(result.current.dates[0].type).toBe('purchase');
      expect(result.current.dates[0].hasData).toBe(false);
      expect(result.current.activeDate?.date).toEqual(testDate);
      expect(result.current.hasAnyDate).toBe(true);
    });

    it('devrait désactiver les autres dates lors de l\'ajout', () => {
      const initialDates = [createTestDate('1', 'purchase')];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      act(() => {
        result.current.selectDate('1');
      });
      
      expect(result.current.activeDateId).toBe('1');
      
      act(() => {
        result.current.addDate(new Date('2025-09-20'));
      });
      
      expect(result.current.dates).toHaveLength(2);
      expect(result.current.activeDateId).not.toBe('1');
      expect(result.current.activeDate?.date).toEqual(new Date('2025-09-20'));
    });

    it('devrait générer un ID unique pour chaque date', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let id1: string = '';
      let id2: string = '';
      
      act(() => {
        id1 = result.current.addDate(new Date('2025-09-15'));
      });
      
      act(() => {
        id2 = result.current.addDate(new Date('2025-09-20'));
      });
      
      expect(result.current.dates).toHaveLength(2);
      expect(id1).not.toBe(id2);
      const ids = result.current.dates.map(d => d.id);
      expect(new Set(ids).size).toBe(2); // Tous les IDs sont uniques
    });
  });

  describe('Modification de date', () => {
    it('devrait mettre à jour la date existante', () => {
      // Créer une date locale d'abord (pas externe)
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let dateId: string;
      act(() => {
        dateId = result.current.addDate(new Date('2025-09-15'));
      });
      
      const newDate = new Date('2025-10-01');
      act(() => {
        result.current.updateDate(dateId, newDate);
      });
      
      expect(result.current.dates[0].date).toEqual(newDate);
      expect(result.current.dates[0].id).toBe(dateId); // L'ID ne change pas
    });

    it('ne devrait rien faire si l\'ID n\'existe pas', () => {
      const initialDates = [createTestDate('1', 'purchase')];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      act(() => {
        result.current.updateDate('inexistant', new Date());
      });
      
      expect(result.current.dates).toHaveLength(1);
      expect(result.current.dates[0].id).toBe('1');
    });
  });

  describe('Suppression de date', () => {
    it('devrait supprimer la date spécifiée', () => {
      // Créer des dates locales (pas externes)
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let id1: string;
      let id2: string;
      act(() => {
        id1 = result.current.addDate(new Date('2025-09-15'));
      });
      
      act(() => {
        id2 = result.current.addDate(new Date('2025-09-20'));
      });
      
      expect(result.current.dates).toHaveLength(2);
      
      act(() => {
        result.current.deleteDate(id1);
      });
      
      expect(result.current.dates).toHaveLength(1);
      expect(result.current.dates[0].id).toBe(id2);
    });

    it('devrait désélectionner si la date active est supprimée', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let dateId: string;
      act(() => {
        dateId = result.current.addDate(new Date('2025-09-15'));
      });
      
      expect(result.current.activeDateId).toBe(dateId);
      
      act(() => {
        result.current.deleteDate(dateId);
      });
      
      expect(result.current.activeDateId).toBeNull();
      expect(result.current.activeDate).toBeNull();
    });

    it('devrait indiquer si une date peut être supprimée', () => {
      const initialDates = [
        createTestDate('1', 'purchase', false),
        createTestDate('2', 'purchase', true), // Avec données
      ];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      expect(result.current.canDeleteDate('1')).toBe(true);
      expect(result.current.canDeleteDate('2')).toBe(false);
      expect(result.current.canDeleteDate('inexistant')).toBe(true);
    });
  });

  describe('Sélection de date', () => {
    it('devrait sélectionner la date spécifiée', () => {
      const initialDates = [
        createTestDate('1', 'purchase'),
        createTestDate('2', 'purchase'),
      ];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      act(() => {
        result.current.selectDate('2');
      });
      
      expect(result.current.activeDateId).toBe('2');
      expect(result.current.activeDate?.id).toBe('2');
    });

    it('devrait désélectionner les autres dates', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let id1: string;
      let id2: string;
      act(() => {
        id1 = result.current.addDate(new Date('2025-09-15'));
        id2 = result.current.addDate(new Date('2025-09-20'));
      });
      
      // La date ajoutée en dernier est déjà active
      expect(result.current.activeDateId).toBe(id2);
      
      act(() => {
        result.current.selectDate(id1);
      });
      
      expect(result.current.activeDateId).toBe(id1);
    });
  });

  describe('Marquage des données', () => {
    it('devrait marquer une date comme ayant des données', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      let dateId: string;
      act(() => {
        dateId = result.current.addDate(new Date('2025-09-15'));
      });
      
      expect(result.current.dates[0].hasData).toBe(false);
      
      act(() => {
        result.current.markDateAsHavingData(dateId);
      });
      
      expect(result.current.dates[0].hasData).toBe(true);
      expect(result.current.datesWithDataCount).toBe(1);
    });

    it('devrait compter les dates avec données', () => {
      const initialDates = [
        createTestDate('1', 'purchase', true),
        createTestDate('2', 'purchase', false),
        createTestDate('3', 'purchase', true),
      ];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      expect(result.current.datesWithDataCount).toBe(2);
    });

    it('devrait indiquer si la date active a des données', () => {
      const initialDates = [createTestDate('1', 'purchase', true)];
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      act(() => {
        result.current.selectDate('1');
      });
      
      expect(result.current.hasActiveDateWithData).toBe(true);
    });
  });

  describe('Réinitialisation', () => {
    it('devrait réinitialiser toutes les dates', () => {
      const { result } = renderHook(() => usePricingDates('purchase'));
      
      act(() => {
        result.current.addDate(new Date('2025-09-15'));
      });
      
      act(() => {
        result.current.addDate(new Date('2025-09-20'));
      });
      
      expect(result.current.dates).toHaveLength(2);
      expect(result.current.activeDateId).not.toBeNull();
      
      act(() => {
        result.current.resetDates();
      });
      
      expect(result.current.dates).toEqual([]);
      expect(result.current.activeDateId).toBeNull();
      expect(result.current.activeDate).toBeNull();
      expect(result.current.hasAnyDate).toBe(false);
    });
  });

  describe('Filtrage par mode', () => {
    it('devrait retourner les dates pour un mode spécifique', () => {
      const initialDates = [
        createTestDate('1', 'purchase'),
        createTestDate('2', 'allotment'),
        createTestDate('3', 'purchase'),
        createTestDate('4', 'allotment'),
      ];
      
      const { result } = renderHook(() => usePricingDates('purchase', initialDates));
      
      const purchaseDates = result.current.getDatesForMode('purchase');
      const allotmentDates = result.current.getDatesForMode('allotment');
      
      expect(purchaseDates).toHaveLength(2);
      expect(allotmentDates).toHaveLength(2);
      expect(purchaseDates.every(d => d.type === 'purchase')).toBe(true);
      expect(allotmentDates.every(d => d.type === 'allotment')).toBe(true);
    });
  });

  describe('Changement de mode', () => {
    it('devrait filtrer automatiquement lors du changement de mode', () => {
      const initialDates = [
        createTestDate('1', 'purchase'),
        createTestDate('2', 'allotment'),
        createTestDate('3', 'purchase'),
      ];
      
      const { result, rerender } = renderHook(
        ({ mode }) => usePricingDates(mode as 'purchase' | 'allotment', initialDates),
        { initialProps: { mode: 'purchase' } }
      );
      
      expect(result.current.dates).toHaveLength(2);
      
      rerender({ mode: 'allotment' });
      
      expect(result.current.dates).toHaveLength(1);
      expect(result.current.dates[0].type).toBe('allotment');
    });
  });
});