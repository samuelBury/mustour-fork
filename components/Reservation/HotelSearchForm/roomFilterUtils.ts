import { RoomSlot, RoomFilter } from "./types";
import { RoomWithPrices } from "@/types/reservation/hotelSearch";

/**
 * Resultat du filtrage pour un slot de chambre.
 */
export interface RoomSlotWithFilteredRooms {
  slot: RoomSlot;
  filteredRooms: RoomWithPrices[];
}

/**
 * Filtre les chambres selon les criteres d'un RoomFilter et la capacite.
 * Les filtres vides sont ignores (acceptent toutes les chambres pour ce critere).
 *
 * @param rooms - Chambres disponibles de l'hotel
 * @param filter - Criteres de filtrage du slot
 * @param assignedPassengersCount - Nombre de passagers assignes a ce slot (0 = pas de filtre capacite)
 * @returns Chambres correspondant a tous les criteres non vides
 */
export const filterRoomsBySlotFilter = (
  rooms: RoomWithPrices[],
  filter: RoomFilter,
  assignedPassengersCount: number = 0
): RoomWithPrices[] => {
  return rooms.filter((room) => {
    // Filtre par capacite: la chambre doit pouvoir accueillir tous les passagers
    if (assignedPassengersCount > 0 && room.capacity < assignedPassengersCount) {
      return false;
    }

    // roomType: match exact avec RoomWithPrices.type
    if (filter.roomType && filter.roomType !== "") {
      if (room.type !== filter.roomType) {
        return false;
      }
    }

    // view: match exact avec RoomWithPrices.view
    if (filter.view && filter.view !== "") {
      if (room.view !== filter.view) {
        return false;
      }
    }

    // options: toutes les options selectionnees doivent etre presentes
    if (filter.options && filter.options.length > 0) {
      const roomEquipmentCodes = room.equipmentOptions.map((eq) => eq.code);
      const allOptionsPresent = filter.options.every((option) =>
        roomEquipmentCodes.includes(option)
      );
      if (!allOptionsPresent) {
        return false;
      }
    }

    return true;
  });
};

/**
 * Filtre les chambres de l'hotel pour chaque slot.
 * Prend en compte le nombre de passagers assignes a chaque slot pour filtrer par capacite.
 *
 * @param rooms - Toutes les chambres disponibles de l'hotel selectionne
 * @param roomSlots - Array des RoomSlots avec leurs filtres et passagers assignes
 * @returns Array de RoomSlots avec leurs chambres filtrees correspondantes
 */
export const filterRoomsForAllSlots = (
  rooms: RoomWithPrices[],
  roomSlots: RoomSlot[]
): RoomSlotWithFilteredRooms[] => {
  return roomSlots.map((slot) => ({
    slot,
    filteredRooms: filterRoomsBySlotFilter(
      rooms,
      slot.filter,
      slot.assignedPassengerIds.length
    ),
  }));
};
