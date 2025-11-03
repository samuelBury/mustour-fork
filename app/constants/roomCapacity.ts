/**
 * Mapping des capacités de chambres vers leurs labels
 * Utilisé pour les réservations individuelles
 */
export const ROOM_CAPACITY_LABELS: Record<number, string> = {
  1: "Individuelle",
  2: "Double",
  3: "Triple",
  4: "Quadruple",
  5: "Quintuple",
  6: "Sextuple",
};

/**
 * Liste des capacités disponibles (1 à 6 personnes)
 */
export const AVAILABLE_ROOM_CAPACITIES = [1, 2, 3, 4, 5, 6] as const;

/**
 * Type pour les capacités de chambres
 */
export type RoomCapacity = (typeof AVAILABLE_ROOM_CAPACITIES)[number];

/**
 * Obtenir le label d'une capacité
 */
export function getRoomCapacityLabel(capacity: number): string {
  return ROOM_CAPACITY_LABELS[capacity] || `${capacity} personnes`;
}
