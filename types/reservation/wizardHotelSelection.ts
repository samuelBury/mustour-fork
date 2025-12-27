import { RoomWithPrices, HotelWithRooms } from "./hotelSearch";
import { PassengerInfo } from "./passengerSelection";

/**
 * Selection d'une chambre dans le wizard avec les informations de prix.
 */
export interface WizardRoomSelection {
  /** ID du slot de chambre */
  slotId: string;
  /** Chambre selectionnee */
  room: RoomWithPrices;
  /** IDs des passagers assignes a cette chambre */
  assignedPassengerIds: string[];
  /** Passagers assignes a cette chambre */
  assignedPassengers: PassengerInfo[];
  /** Prix par nuit pour cette chambre */
  pricePerNight: number;
  /** Prix total pour cette chambre (pricePerNight × nights) */
  totalPrice: number;
}

/**
 * Selection complete d'un hotel via le wizard.
 * Contient toutes les chambres selectionnees et les informations de prix.
 */
export interface WizardHotelSelection {
  /** ID unique de la selection (genere cote client) */
  id: string;
  /** Hotel selectionne */
  hotel: HotelWithRooms;
  /** Chambres selectionnees avec leurs prix */
  roomSelections: WizardRoomSelection[];
  /** Date d'arrivee (ISO string) */
  checkInDate: string;
  /** Date de depart (ISO string) */
  checkOutDate: string;
  /** Nombre de nuits */
  nights: number;
  /** Prix total du sejour (somme de tous les totalPrice des rooms) */
  totalStayPrice: number;
}
