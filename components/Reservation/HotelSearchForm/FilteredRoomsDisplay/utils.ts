import { differenceInDays, parseISO } from "date-fns";
import { roomTypeOptions } from "@/components/Hosting/RoomDetails/RoomDetailsService";
import { RoomSlot, PassengerInfo } from "../types";

/**
 * Calcule le nombre de nuits entre deux dates.
 */
export const calculateNights = (checkIn: string, checkOut: string): number => {
  if (!checkIn || !checkOut) return 0;
  try {
    return differenceInDays(parseISO(checkOut), parseISO(checkIn));
  } catch {
    return 0;
  }
};

/**
 * Retourne le label d'un type de chambre a partir de sa valeur.
 */
export const getRoomTypeLabel = (value: string): string => {
  const found = roomTypeOptions.roomTypes.find((rt) => rt.value === value);
  return found ? found.label : value;
};

/**
 * Retourne le label d'une vue a partir de sa valeur.
 */
export const getViewLabel = (value: string): string => {
  const found = roomTypeOptions.viewOptions.find((v) => v.value === value);
  return found ? found.label : value;
};

/**
 * Retourne le label d'une option d'equipement a partir de sa valeur.
 */
export const getEquipmentLabel = (value: string): string => {
  const found = roomTypeOptions.equipmentOptions.find(
    (eq) => eq.value === value
  );
  return found ? found.label : value;
};

/**
 * Retourne les passagers assignes a un slot.
 */
export const getAssignedPassengers = (
  slot: RoomSlot,
  passengers: PassengerInfo[]
): PassengerInfo[] => {
  return passengers.filter((p) => {
    const passengerId = `${p.type}-${p.index}`;
    return slot.assignedPassengerIds.includes(passengerId);
  });
};
