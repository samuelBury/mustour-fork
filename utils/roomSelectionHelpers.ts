import type { RoomSelectionsByDate, DateRoomSelections, PricingDate } from '@/types/hostingPricing';

/**
 * Prépare les sélections de chambres pour l'envoi au backend
 * Filtre les dates sans sélections et formate les données
 */
export const prepareRoomSelectionsForAPI = (
  selections: RoomSelectionsByDate,
  dates: PricingDate[]
): DateRoomSelections[] => {
  return Object.entries(selections)
    .filter(([_, roomIds]) => roomIds.length > 0) // Ignorer les dates sans sélections
    .map(([dateId, selectedRoomIds]) => {
      const date = dates.find(d => d.id === dateId);
      if (!date) {
        throw new Error(`Date with id ${dateId} not found`);
      }
      return {
        dateId,
        date: date.date,
        selectedRoomIds
      };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime()); // Trier par date chronologique
};

/**
 * Valide que toutes les dates actives ont au moins une chambre sélectionnée
 */
export const validateAllDatesHaveSelections = (
  selections: RoomSelectionsByDate,
  activeDateIds: string[]
): { isValid: boolean; missingDates: string[] } => {
  const missingDates = activeDateIds.filter(
    dateId => !selections[dateId] || selections[dateId].length === 0
  );
  
  return {
    isValid: missingDates.length === 0,
    missingDates
  };
};

/**
 * Nettoie les sélections en supprimant les dates qui n'existent plus
 */
export const cleanupObsoleteSelections = (
  selections: RoomSelectionsByDate,
  validDateIds: string[]
): RoomSelectionsByDate => {
  const cleaned: RoomSelectionsByDate = {};
  
  validDateIds.forEach(dateId => {
    if (selections[dateId]) {
      cleaned[dateId] = selections[dateId];
    }
  });
  
  return cleaned;
};

/**
 * Fusionne les sélections de plusieurs dates
 * Utile pour obtenir toutes les chambres uniques sélectionnées
 */
export const mergeRoomSelections = (
  selections: RoomSelectionsByDate
): string[] => {
  const allRoomIds = new Set<string>();
  
  Object.values(selections).forEach(roomIds => {
    roomIds.forEach(id => allRoomIds.add(id));
  });
  
  return Array.from(allRoomIds);
};

/**
 * Compte le nombre total de chambres sélectionnées à travers toutes les dates
 */
export const countTotalSelectedRooms = (
  selections: RoomSelectionsByDate
): { total: number; byDate: Record<string, number> } => {
  const byDate: Record<string, number> = {};
  let total = 0;
  
  Object.entries(selections).forEach(([dateId, roomIds]) => {
    byDate[dateId] = roomIds.length;
    total += roomIds.length;
  });
  
  return { total, byDate };
};

/**
 * Copie les sélections d'une date vers une autre
 * Utile pour dupliquer rapidement une configuration
 */
export const copySelectionsToDate = (
  selections: RoomSelectionsByDate,
  fromDateId: string,
  toDateId: string
): RoomSelectionsByDate => {
  const sourceSelection = selections[fromDateId] || [];
  
  return {
    ...selections,
    [toDateId]: [...sourceSelection] // Créer une copie pour éviter les références partagées
  };
};