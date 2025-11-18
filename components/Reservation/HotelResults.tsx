"use client";

import { useState } from "react";
import { Building, Star, MapPin } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import { toast } from "@/components/ui/use-toast";
import {
  HotelSearchResponse,
  HotelSearchResult,
} from "@/types/reservation/hotelSearch";
import { HotelSelectionData } from "@/types/reservation/hotelSelection";

interface HotelResultsProps {
  results: HotelSearchResponse | null;
  isLoading: boolean;
  checkInDate: string;
  checkOutDate: string;
  onAddHotelSelection?: (selection: HotelSelectionData) => void;
}

const HotelResults = ({
  results,
  isLoading,
  checkInDate,
  checkOutDate,
  onAddHotelSelection,
}: HotelResultsProps) => {
  const [selectedCombination, setSelectedCombination] = useState<
    Record<string, number>
  >({});

  if (isLoading) {
    return (
      <div className="mt-6 p-4 border rounded-lg bg-gray-50">
        <p className="text-center">Recherche en cours...</p>
      </div>
    );
  }

  if (!results?.data || results.data.length === 0) {
    return null;
  }

  const renderStars = (starCount: number) => {
    return Array.from({ length: 5 }).map((_, index) => (
      <Star
        key={index}
        size={16}
        fill={index < starCount ? "#FFD700" : "none"}
        stroke={index < starCount ? "#FFD700" : "#CBD5E0"}
      />
    ));
  };

  // Fonction pour gérer la sélection d'une combinaison
  const handleCombinationSelection = (
    hotel: HotelSearchResult,
    comboIndex: number
  ) => {
    setSelectedCombination((prev) => ({
      ...prev,
      [hotel.id]: comboIndex,
    }));

    // Créer l'objet de sélection avec toutes les données nécessaires
    const selection: HotelSelectionData = {
      hotelId: hotel.id,
      hotelTitle: hotel.title,
      checkInDate,
      checkOutDate,
      combination: hotel.combinations[comboIndex],
    };

    // Appeler le callback parent si fourni
    onAddHotelSelection?.(selection);
  };

  // Fonction pour calculer le prix moyen par nuit pour un occupant depuis roomDetails
  const getAveragePriceForOccupant = (
    nightlyBreakdown: HotelSearchResult["combinations"][0]["nightlyBreakdown"],
    roomIndex: number,
    occupantAgeTypeId: string,
    occupantPosition: number
  ): number => {
    if (!nightlyBreakdown || nightlyBreakdown.length === 0) return 0;

    let totalPrice = 0;
    const numberOfNights = nightlyBreakdown.length;

    // Parcourir chaque nuit
    nightlyBreakdown.forEach((night) => {
      const roomDetail = night.roomDetails?.[roomIndex];
      if (!roomDetail) return;

      // Trouver l'occupant correspondant dans cette chambre
      const matchingOccupant = roomDetail.occupants.find(
        (occ) =>
          occ.ageTypeId === occupantAgeTypeId &&
          occ.position === occupantPosition
      );

      if (matchingOccupant) {
        if (matchingOccupant.price !== null) {
          totalPrice += matchingOccupant.price;
        }
      }
    });

    // Retourner le prix moyen par nuit
    return numberOfNights > 0 ? totalPrice / numberOfNights : 0;
  };

  return (
    <div className="mt-6 space-y-4">
      <h3 className="text-lg font-semibold">
        Résultats de recherche ({results.count} hôtel
        {results.count > 1 ? "s" : ""})
      </h3>

      {results.data.map((hotel) => {
        // Récupérer toutes les combinaisons directement
        const allCombinations = hotel.combinations || [];

        if (allCombinations.length === 0) {
          return null;
        }

        // Calculer le nombre de nuits
        const totalNights = allCombinations[0]?.totalNights || 1;

        // Construire les colonnes d'âge

        return (
          <BlockTitle
            key={hotel.id}
            title={hotel.title || "Hôtel"}
            icon={<Building className="w-5 h-5" />}
            color="#2E7D32"
            defaultFolded={false}
            rightElement={
              <div className="flex items-center gap-1">
                {renderStars(hotel.stars || 0)}
              </div>
            }
          >
            <div className="space-y-4">
              {/* Adresse de l'hôtel */}
              <div className="flex items-center gap-2 text-gray-600">
                <MapPin className="w-4 h-4" />
                <div className="flex items-end gap-1">
                  <span>
                    {hotel.address && `${hotel.address}, `}
                    {hotel.postalCode && `${hotel.postalCode} `}
                    {hotel.city}
                    {hotel.country && `, ${hotel.country}`}
                  </span>
                  {(checkInDate || checkOutDate) && (
                    <span className="text-sm font-medium text-gray-700">
                      {checkInDate && `Arrivée: ${checkInDate}`}
                      {checkInDate && checkOutDate && ` • `}
                      {checkOutDate && `Départ: ${checkOutDate}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Affichage de chaque combinaison */}
              <div className="space-y-4">
                {allCombinations.map((combination, comboIndex) => {
                  const isSelected =
                    selectedCombination[hotel.id] === comboIndex;
                  const borderColor = isSelected
                    ? "border-blue-600"
                    : "border-gray-300";
                  const bgColor = isSelected ? "bg-blue-50" : "bg-gray-50";

                  // console.log("totalNightPrices", totalNightPrices);

                  return (
                    <div
                      key={comboIndex}
                      className={`border-l-4 ${borderColor} rounded p-3 ${bgColor}`}
                    >
                      {/* En-tête de la combinaison */}
                      <div className="flex items-center gap-3 mb-3">
                        <input
                          type="radio"
                          name={`hotel-${hotel.id}`}
                          checked={isSelected}
                          onChange={() =>
                            handleCombinationSelection(hotel, comboIndex)
                          }
                          className="w-4 h-4 cursor-pointer"
                        />
                        <span className="font-semibold text-lg">
                          Combinaison {comboIndex + 1}
                        </span>
                        <span className="text-blue-700 font-bold text-lg">
                          {combination.totalPrice}€
                        </span>
                        <span className="text-sm text-gray-600">
                          ({combination.rooms.length} chambre
                          {combination.rooms.length > 1 ? "s" : ""})
                        </span>
                      </div>

                      {/* Tableau des chambres de cette combinaison */}
                      <div className="space-y-4">
                        {combination.rooms.map((room, roomIndex) => {
                          // Extraire les occupants de cette chambre depuis le premier nightlyBreakdown
                          const firstNight = combination.nightlyBreakdown?.[0];
                          const roomDetail =
                            firstNight?.roomDetails?.[roomIndex];

                          if (!roomDetail) {
                            return (
                              <div
                                key={roomIndex}
                                className="p-3 border rounded bg-red-50"
                              >
                                <p className="text-red-600">
                                  Erreur: Impossible de charger les détails de
                                  la chambre {roomIndex + 1}
                                </p>
                              </div>
                            );
                          }

                          const roomOccupants = roomDetail.occupants;

                          // Alterner les couleurs de fond pour chaque chambre

                          const headerBgColor =
                            roomIndex % 2 === 0
                              ? "bg-blue-200"
                              : "bg-indigo-200";

                          return (
                            <div
                              key={roomIndex}
                              className="border rounded-lg overflow-hidden"
                            >
                              <div className="overflow-x-auto">
                                <table className={`w-full border-collapse `}>
                                  <thead>
                                    <tr className={headerBgColor}>
                                      <th className="border p-3 text-left font-semibold">
                                        Chambre
                                      </th>
                                      {roomOccupants.map((occupant, idx) => (
                                        <th
                                          key={idx}
                                          className="border p-3 text-center font-semibold"
                                        >
                                          {occupant.ageTypeName}{" "}
                                          {occupant.position
                                            ? occupant.position
                                            : ""}
                                        </th>
                                      ))}
                                      <th className="border p-3 text-center font-bold">
                                        TOTAL
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr className="hover:bg-gray-50">
                                      <td className="border p-3 font-medium">
                                        {room.roomName}{" "}
                                        <span className="text-xs text-gray-500">
                                          ({room.capacity} personnes)
                                        </span>
                                      </td>

                                      {roomOccupants.map((occupant, idx) => {
                                        const avgPrice =
                                          getAveragePriceForOccupant(
                                            combination.nightlyBreakdown,
                                            roomIndex,
                                            occupant.ageTypeId,
                                            occupant.position
                                          );
                                        const totalPrice =
                                          avgPrice * totalNights;

                                        return (
                                          <td
                                            key={idx}
                                            className="border p-3 text-center"
                                          >
                                            {avgPrice > 0 ? (
                                              <span>
                                                {avgPrice.toFixed(2)}€ ×{" "}
                                                {totalNights} ={" "}
                                                {totalPrice.toFixed(2)}€
                                              </span>
                                            ) : (
                                              <span className="text-red-600 font-semibold text-sm">
                                                Non tarifé
                                              </span>
                                            )}
                                          </td>
                                        );
                                      })}

                                      <td className="border p-3 text-center font-semibold">
                                        {roomOccupants
                                          .reduce((sum, occ) => {
                                            const avgPrice =
                                              getAveragePriceForOccupant(
                                                combination.nightlyBreakdown,
                                                roomIndex,
                                                occ.ageTypeId,
                                                occ.position
                                              );
                                            return sum + avgPrice * totalNights;
                                          }, 0)
                                          .toFixed(2)}
                                        €
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}

                        {/* Ligne de total de la combinaison */}
                        <div className="mt-4 p-3 bg-gray-100 rounded-lg font-bold flex justify-between items-center border-t-2 border-gray-400">
                          <span>TOTAL COMBINAISON {comboIndex + 1}</span>
                          <span className="text-lg text-blue-600">
                            {combination.totalPrice}€
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </BlockTitle>
        );
      })}
    </div>
  );
};

export default HotelResults;
