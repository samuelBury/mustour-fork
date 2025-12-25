"use client";

import { useMemo } from "react";
import { Building2, BedDouble, Eye, AlertCircle, Users } from "lucide-react";
import Button from "@/components/Button";
import OptionsIcon from "@/components/Hosting/OptionsIcon";
import { RoomSlot, PassengerInfo } from "./types";
import {
  RoomWithPrices,
  HotelWithRooms,
} from "@/types/reservation/hotelSearch";
import {
  filterRoomsForAllSlots,
  RoomSlotWithFilteredRooms,
} from "./roomFilterUtils";
import { roomTypeOptions } from "@/components/Hosting/RoomDetails/RoomDetailsService";
import { calculateRoomPriceForPassengers } from "./roomPriceCalculator";

interface FilteredRoomsDisplayProps {
  /** L'hotel selectionne avec ses chambres */
  hotel: HotelWithRooms;
  /** Slots de chambres avec leurs filtres */
  roomSlots: RoomSlot[];
  /** Liste des passagers pour calculer les prix */
  passengers: PassengerInfo[];
  /** Callback quand une chambre est selectionnee pour un slot */
  onRoomSelected?: (slotId: string, room: RoomWithPrices) => void;
}

/**
 * Retourne le label d'un type de chambre a partir de sa valeur.
 */
const getRoomTypeLabel = (value: string): string => {
  const found = roomTypeOptions.roomTypes.find((rt) => rt.value === value);
  return found ? found.label : value;
};

/**
 * Retourne le label d'une vue a partir de sa valeur.
 */
const getViewLabel = (value: string): string => {
  const found = roomTypeOptions.viewOptions.find((v) => v.value === value);
  return found ? found.label : value;
};

/**
 * Retourne le label d'une option d'equipement a partir de sa valeur.
 */
const getEquipmentLabel = (value: string): string => {
  const found = roomTypeOptions.equipmentOptions.find(
    (eq) => eq.value === value
  );
  return found ? found.label : value;
};

/**
 * Affiche une carte de chambre dans les resultats filtres.
 */
const RoomCard = ({
  room,
  assignedPassengers,
  onSelect,
}: {
  room: RoomWithPrices;
  assignedPassengers: PassengerInfo[];
  onSelect?: () => void;
}) => {
  // Calcul du prix pour les passagers assignes
  const priceCalculation = useMemo(
    () => calculateRoomPriceForPassengers(room.prices, assignedPassengers),
    [room.prices, assignedPassengers]
  );

  const hasPassengers = assignedPassengers.length > 0;

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
      {/* Nom de la chambre */}
      <h4 className="font-semibold text-gray-800 mb-3">{room.name}</h4>

      <div className="flex gap-4">
        {/* Photo ou placeholder - à gauche */}
        <div className="w-40 h-40 bg-gray-100 rounded-lg relative overflow-hidden flex-shrink-0">
          {room.photo ? (
            <img
              src={room.photo}
              alt={room.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BedDouble className="w-8 h-8 text-gray-300" />
            </div>
          )}
        </div>

        {/* Détails de la chambre - section centrale */}
        <div className="flex-1 flex flex-col">
          {/* Type et vue */}
          <div className="flex gap-4 text-sm text-gray-600 mb-3">
            {room.type && (
              <span className="flex items-center gap-1.5">
                <BedDouble className="w-4 h-4" />
                {getRoomTypeLabel(room.type)}
              </span>
            )}
            {room.view && (
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                {getViewLabel(room.view)}
              </span>
            )}
          </div>

          {/* Equipements */}
          {room.equipmentOptions.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {room.equipmentOptions.map((eq) => (
                <span
                  key={eq.code}
                  className="text-gray-500 text-base"
                  title={eq.label || getEquipmentLabel(eq.code)}
                >
                  <OptionsIcon value={eq.code} />
                </span>
              ))}
            </div>
          )}

          {/* Capacite et disponibilite */}
          <div className="flex gap-6 text-sm text-gray-600">
            <span>Capacite: {room.capacity} pers.</span>
            <span>Dispo: {room.quantity}</span>
          </div>
        </div>

        {/* Section prix - à droite */}
        <div className="w-80 flex flex-col border-l border-gray-100 pl-4">
          {hasPassengers ? (
            <>
              <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-2">
                <Users className="w-4 h-4" />
                <span>Prix par passager:</span>
              </div>
              <div className="space-y-1 mb-3">
                {priceCalculation.passengers.map((p) => (
                  <div
                    key={p.passengerId}
                    className="flex justify-between text-sm"
                  >
                    <span className="text-gray-700">
                      {p.passengerLabel}
                      {p.isOutsideParentRoom && (
                        <span className="ml-1 text-xs text-orange-500">
                          (seul)
                        </span>
                      )}
                    </span>
                    <span className="text-gray-900 font-medium">
                      {p.pricePerNight > 0
                        ? `${p.pricePerNight.toFixed(2)} EUR`
                        : "-"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="font-semibold text-gray-800 text-sm">
                  Total/nuit
                </span>
                <span className="font-bold text-emerald-600 text-lg">
                  {priceCalculation.totalPerNight.toFixed(2)} EUR
                </span>
              </div>
              {!priceCalculation.hasAllPrices && (
                <p className="text-xs text-orange-500 mt-2">
                  Prix incomplet - certains passagers sans tarif
                </p>
              )}
            </>
          ) : (
            <div className="text-sm text-gray-500 flex items-center justify-center h-full">
              Assignez des passagers pour voir les prix
            </div>
          )}

          {/* Bouton Selectionner */}
          {onSelect && (
            <Button
              onClick={onSelect}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg text-sm mt-auto"
            >
              Selectionner
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Affiche les chambres pour un slot.
 */
const SlotSection = ({
  slotData,
  assignedPassengers,
  onRoomSelected,
}: {
  slotData: RoomSlotWithFilteredRooms;
  assignedPassengers: PassengerInfo[];
  onRoomSelected?: (room: RoomWithPrices) => void;
}) => {
  const { slot, filteredRooms } = slotData;
  const hasFilters =
    slot.filter.roomType || slot.filter.view || slot.filter.options.length > 0;

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
      {/* Header du slot */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg text-gray-800">
            Chambre {slot.index + 1}
          </h3>
          {assignedPassengers.length > 0 && (
            <p className="text-sm text-gray-500">
              {assignedPassengers.map((p) => p.label).join(", ")}
            </p>
          )}
        </div>
        <span className="text-sm text-gray-500">
          {filteredRooms.length} chambre
          {filteredRooms.length > 1 ? "s" : ""} disponible
          {filteredRooms.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Affichage des filtres actifs */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 mb-4">
          {slot.filter.roomType && (
            <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-sm rounded">
              Type: {getRoomTypeLabel(slot.filter.roomType)}
            </span>
          )}
          {slot.filter.view && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded">
              Vue: {getViewLabel(slot.filter.view)}
            </span>
          )}
          {slot.filter.options.map((opt) => (
            <span
              key={opt}
              className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
            >
              {getEquipmentLabel(opt)}
            </span>
          ))}
        </div>
      )}

      {/* Grille des chambres ou etat vide */}
      {filteredRooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              assignedPassengers={assignedPassengers}
              onSelect={onRoomSelected ? () => onRoomSelected(room) : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-gray-500">
          <AlertCircle className="w-10 h-10 mb-2" />
          <p>Aucune chambre ne correspond aux criteres</p>
          <p className="text-sm">Essayez de modifier les filtres</p>
        </div>
      )}
    </div>
  );
};

/**
 * Retourne les passagers assignes a un slot.
 */
const getAssignedPassengers = (
  slot: RoomSlot,
  passengers: PassengerInfo[]
): PassengerInfo[] => {
  return passengers.filter((p) => {
    const passengerId = `${p.type}-${p.index}`;
    return slot.assignedPassengerIds.includes(passengerId);
  });
};

/**
 * Composant principal affichant les chambres filtrees pour tous les slots.
 */
const FilteredRoomsDisplay = ({
  hotel,
  roomSlots,
  passengers,
  onRoomSelected,
}: FilteredRoomsDisplayProps) => {
  // Calcul des chambres filtrees pour chaque slot (memoize)
  const filteredRoomsPerSlot = useMemo(
    () => filterRoomsForAllSlots(hotel.rooms, roomSlots),
    [hotel.rooms, roomSlots]
  );

  return (
    <div className="space-y-6">
      {/* Header hotel */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
            <Building2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="font-semibold text-emerald-800">{hotel.title}</h2>
            <p className="text-sm text-emerald-600">
              {hotel.rooms.length} type
              {hotel.rooms.length > 1 ? "s" : ""} de chambre disponible
              {hotel.rooms.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Slots avec chambres filtrees */}
      {filteredRoomsPerSlot.map((slotData) => (
        <SlotSection
          key={slotData.slot.id}
          slotData={slotData}
          assignedPassengers={getAssignedPassengers(slotData.slot, passengers)}
          onRoomSelected={
            onRoomSelected
              ? (room) => onRoomSelected(slotData.slot.id, room)
              : undefined
          }
        />
      ))}
    </div>
  );
};

export default FilteredRoomsDisplay;
