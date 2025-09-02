import {
  prepareRoomSelectionsForAPI,
  validateAllDatesHaveSelections,
  cleanupObsoleteSelections,
  mergeRoomSelections,
  countTotalSelectedRooms,
  copySelectionsToDate
} from '@/utils/roomSelectionHelpers';
import type { RoomSelectionsByDate, PricingDate } from '@/types/hostingPricing';

describe('roomSelectionHelpers', () => {
  const createMockDate = (id: string, date: string): PricingDate => ({
    id,
    date: new Date(date),
    isActive: false,
    hasData: false,
    type: 'purchase'
  });

  describe('prepareRoomSelectionsForAPI', () => {
    it('devrait formater les sélections pour l\'API', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1', 'room2'],
        'date2': ['room3'],
        'date3': [] // Devrait être ignorée
      };
      
      const dates: PricingDate[] = [
        createMockDate('date1', '2025-09-01'),
        createMockDate('date2', '2025-09-15'),
        createMockDate('date3', '2025-09-30')
      ];
      
      const result = prepareRoomSelectionsForAPI(selections, dates);
      
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        dateId: 'date1',
        date: new Date('2025-09-01'),
        selectedRoomIds: ['room1', 'room2']
      });
      expect(result[1]).toEqual({
        dateId: 'date2',
        date: new Date('2025-09-15'),
        selectedRoomIds: ['room3']
      });
    });

    it('devrait trier les résultats par date chronologique', () => {
      const selections: RoomSelectionsByDate = {
        'date2': ['room2'],
        'date1': ['room1'],
        'date3': ['room3']
      };
      
      const dates: PricingDate[] = [
        createMockDate('date1', '2025-09-15'),
        createMockDate('date2', '2025-09-01'),
        createMockDate('date3', '2025-09-30')
      ];
      
      const result = prepareRoomSelectionsForAPI(selections, dates);
      
      expect(result[0].dateId).toBe('date2'); // 01 septembre
      expect(result[1].dateId).toBe('date1'); // 15 septembre
      expect(result[2].dateId).toBe('date3'); // 30 septembre
    });

    it('devrait lever une erreur si une date n\'existe pas', () => {
      const selections: RoomSelectionsByDate = {
        'date_invalid': ['room1']
      };
      
      const dates: PricingDate[] = [
        createMockDate('date1', '2025-09-01')
      ];
      
      expect(() => prepareRoomSelectionsForAPI(selections, dates))
        .toThrow('Date with id date_invalid not found');
    });
  });

  describe('validateAllDatesHaveSelections', () => {
    it('devrait valider que toutes les dates ont des sélections', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1'],
        'date2': ['room2', 'room3']
      };
      
      const result = validateAllDatesHaveSelections(selections, ['date1', 'date2']);
      
      expect(result.isValid).toBe(true);
      expect(result.missingDates).toEqual([]);
    });

    it('devrait identifier les dates sans sélections', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1'],
        'date2': [],
        'date3': ['room3']
      };
      
      const result = validateAllDatesHaveSelections(selections, ['date1', 'date2', 'date3', 'date4']);
      
      expect(result.isValid).toBe(false);
      expect(result.missingDates).toEqual(['date2', 'date4']);
    });
  });

  describe('cleanupObsoleteSelections', () => {
    it('devrait supprimer les sélections des dates obsolètes', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1'],
        'date2': ['room2'],
        'date3': ['room3'],
        'date_old': ['room4']
      };
      
      const validDateIds = ['date1', 'date2', 'date3'];
      const result = cleanupObsoleteSelections(selections, validDateIds);
      
      expect(result).toEqual({
        'date1': ['room1'],
        'date2': ['room2'],
        'date3': ['room3']
      });
      expect(result).not.toHaveProperty('date_old');
    });

    it('devrait préserver uniquement les dates valides', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1'],
        'date2': ['room2']
      };
      
      const validDateIds = ['date1', 'date3'];
      const result = cleanupObsoleteSelections(selections, validDateIds);
      
      expect(result).toEqual({
        'date1': ['room1']
      });
      expect(result).not.toHaveProperty('date2');
    });
  });

  describe('mergeRoomSelections', () => {
    it('devrait fusionner toutes les sélections uniques', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1', 'room2'],
        'date2': ['room2', 'room3'],
        'date3': ['room1', 'room4']
      };
      
      const result = mergeRoomSelections(selections);
      
      expect(result).toEqual(['room1', 'room2', 'room3', 'room4']);
      expect(result).toHaveLength(4);
    });

    it('devrait retourner un tableau vide si aucune sélection', () => {
      const selections: RoomSelectionsByDate = {};
      
      const result = mergeRoomSelections(selections);
      
      expect(result).toEqual([]);
    });
  });

  describe('countTotalSelectedRooms', () => {
    it('devrait compter le total et par date', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1', 'room2'],
        'date2': ['room3'],
        'date3': ['room4', 'room5', 'room6']
      };
      
      const result = countTotalSelectedRooms(selections);
      
      expect(result.total).toBe(6);
      expect(result.byDate).toEqual({
        'date1': 2,
        'date2': 1,
        'date3': 3
      });
    });

    it('devrait gérer les dates sans sélections', () => {
      const selections: RoomSelectionsByDate = {
        'date1': [],
        'date2': ['room1']
      };
      
      const result = countTotalSelectedRooms(selections);
      
      expect(result.total).toBe(1);
      expect(result.byDate).toEqual({
        'date1': 0,
        'date2': 1
      });
    });
  });

  describe('copySelectionsToDate', () => {
    it('devrait copier les sélections d\'une date à une autre', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1', 'room2'],
        'date2': ['room3']
      };
      
      const result = copySelectionsToDate(selections, 'date1', 'date3');
      
      expect(result).toEqual({
        'date1': ['room1', 'room2'],
        'date2': ['room3'],
        'date3': ['room1', 'room2']
      });
    });

    it('devrait créer une copie indépendante', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1']
      };
      
      const result = copySelectionsToDate(selections, 'date1', 'date2');
      
      // Modifier la copie ne doit pas affecter l'original
      result['date2'].push('room2');
      
      expect(result['date1']).toEqual(['room1']);
      expect(result['date2']).toEqual(['room1', 'room2']);
    });

    it('devrait gérer la copie depuis une date inexistante', () => {
      const selections: RoomSelectionsByDate = {
        'date1': ['room1']
      };
      
      const result = copySelectionsToDate(selections, 'date_missing', 'date2');
      
      expect(result['date2']).toEqual([]);
    });
  });
});