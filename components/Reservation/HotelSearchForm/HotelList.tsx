"use client";

/**
 * HotelList - Affiche la liste des hôtels disponibles après recherche.
 *
 * Phase A du flux de sélection:
 * - Affiche les hôtels avec photo, nom, étoiles, ville
 * - Bouton "Sélectionner" pour passer à la sélection des chambres
 *
 * @see useMultiRoomHotelSearch pour la gestion de l'état
 */

import { Star, MapPin, Building2 } from "lucide-react";
import Button from "@/components/Button";
import { HotelWithRooms } from "@/types/reservation/hotelSearch";

interface HotelListProps {
  /** Liste des hôtels à afficher */
  hotels: HotelWithRooms[];
  /** Callback appelé lors de la sélection d'un hôtel */
  onSelectHotel: (hotel: HotelWithRooms) => void;
}

/**
 * Affiche les étoiles de notation d'un hôtel.
 *
 * @param stars - Nombre d'étoiles (1-5)
 */
const StarRating = ({ stars }: { stars: number }) => {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`w-4 h-4 ${
            index < stars
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }`}
        />
      ))}
    </div>
  );
};

/**
 * Carte individuelle d'un hôtel dans la liste.
 */
const HotelCard = ({
  hotel,
  onSelect,
}: {
  hotel: HotelWithRooms;
  onSelect: () => void;
}) => {
  // Construire l'adresse complète
  const locationParts = [hotel.city, hotel.country].filter(Boolean);
  const locationText = locationParts.join(", ") || hotel.address;

  // Prix minimum par nuit parmi toutes les chambres et tous les ageTypes
  const minPricePerNight =
    hotel.rooms.length > 0
      ? Math.min(
          ...hotel.rooms.flatMap((r) => r.prices.map((p) => p.pricePerNight))
        )
      : null;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Photo ou placeholder */}
      <div className="aspect-video bg-gray-100 relative">
        {hotel.photo ? (
          <img
            src={hotel.photo}
            alt={hotel.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Building2 className="w-12 h-12 text-gray-300" />
          </div>
        )}

        {/* Badge prix */}
        {minPricePerNight !== null && minPricePerNight > 0 && (
          <div className="absolute top-2 right-2 bg-emerald-500 text-white text-sm font-semibold px-2 py-1 rounded">
            À partir de {minPricePerNight.toFixed(0)} EUR/nuit
          </div>
        )}
      </div>

      {/* Contenu */}
      <div className="p-4">
        {/* Étoiles */}
        {hotel.stars && (
          <div className="mb-2">
            <StarRating stars={hotel.stars} />
          </div>
        )}

        {/* Nom de l'hôtel */}
        <h3 className="font-semibold text-gray-900 text-lg mb-1 line-clamp-1">
          {hotel.title}
        </h3>

        {/* Localisation */}
        {locationText && (
          <div className="flex items-center gap-1 text-gray-500 text-sm mb-3">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="line-clamp-1">{locationText}</span>
          </div>
        )}

        {/* Nombre de chambres disponibles */}
        <div className="text-sm text-gray-600 mb-4">
          {hotel.rooms.length} chambre
          {hotel.rooms.length > 1 ? "s" : ""} disponible
          {hotel.rooms.length > 1 ? "s" : ""}
        </div>

        {/* Bouton Sélectionner */}
        <Button
          type="button"
          onClick={onSelect}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg transition-colors"
        >
          Sélectionner
        </Button>
      </div>
    </div>
  );
};

/**
 * Liste des hôtels disponibles.
 * Affiche une grille responsive de cartes hôtel.
 */
const HotelList = ({ hotels, onSelectHotel }: HotelListProps) => {
  if (hotels.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-lg">
        <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">Aucun hôtel trouvé</p>
        <p className="text-gray-400 text-sm mt-1">
          Essayez de modifier vos critères de recherche
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* En-tête avec compteur */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">
          {hotels.length} hôtel{hotels.length > 1 ? "s" : ""} trouvé
          {hotels.length > 1 ? "s" : ""}
        </h2>
      </div>

      {/* Grille des hôtels */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hotels.map((hotel) => (
          <HotelCard
            key={hotel.id}
            hotel={hotel}
            onSelect={() => onSelectHotel(hotel)}
          />
        ))}
      </div>
    </div>
  );
};

export default HotelList;
