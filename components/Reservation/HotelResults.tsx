"use client";

import { useMemo, useState } from "react";
import { Building, Star, MapPin } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import {
  HotelRoomConfig,
  HotelSearchResponse,
  HotelSearchResult,
  RoomInCombination,
} from "@/types/reservation/hotelSearch";

interface HotelResultsProps {
  results: HotelSearchResponse | null;
  isLoading: boolean;
  checkInDate: string;
  checkOutDate: string;
  searchedRooms?: HotelRoomConfig[];
}

const HotelResults = ({
  results,
  isLoading,
  checkInDate,
  checkOutDate,
  searchedRooms,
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
  const handleCombinationSelection = (hotelId: string, comboIndex: number) => {
    setSelectedCombination((prev) => ({
      ...prev,
      [hotelId]: comboIndex,
    }));
  };

  // Fonction pour calculer le prix moyen par nuit pour une personne depuis nightlyBreakdown
  const getAveragePriceForPerson = (
    nightlyBreakdown: HotelSearchResult["periods"][0]["purchaseDates"][0]["bestCombinations"][0]["nightlyBreakdown"],
    person: {
      type: string;
      age?: number;
      position: number;
      label: string;
    }
  ): number => {
    if (!nightlyBreakdown || nightlyBreakdown.length === 0) return 0;

    let totalPrice = 0;
    const numberOfNights = nightlyBreakdown.length;

    // Déterminer l'âge et l'unité d'âge de la personne
    const personAge = person.age || 0;
    // Les adultes n'ont pas d'âge spécifié, on utilise un âge adulte par défaut
    const effectiveAge = person.type === "adult" ? 30 : personAge;
    // Les bébés sont en mois, les autres en années
    const ageUnit = person.type === "baby" ? "MONTHS" : "YEARS";

    // Parcourir chaque nuit
    nightlyBreakdown.forEach((night) => {
      if (!night.ageTypeDetails) return;

      // Trouver l'ageTypeDetail qui correspond à cette personne
      const matchingAgeType = night.ageTypeDetails.find((atd) => {
        // Vérifier la position
        if (atd.position !== person.position) return false;

        // Vérifier que l'âge de la personne est dans la tranche d'âge
        if (effectiveAge < atd.minAge || effectiveAge > atd.maxAge)
          return false;

        // Vérifier l'unité d'âge
        if (atd.ageUnit !== ageUnit) return false;

        return true;
      });

      if (matchingAgeType) {
        totalPrice += matchingAgeType.unitPrice;
      }
    });

    // Retourner le prix moyen par nuit
    return numberOfNights > 0 ? totalPrice / numberOfNights : 0;
  };

  const ageColumns: Array<{
    type: string;
    label: string;
    age?: number;
    position: number;
  }> = [];
  if (searchedRooms && searchedRooms.length > 0) {
    searchedRooms.forEach((room: HotelRoomConfig) => {
      for (let i = 0; i < room.adults; i++) {
        ageColumns.push({
          type: "adult",
          position: i + 1,
          label: `Adulte ${
            ageColumns.filter((c) => c.type === "adult").length + 1
          }`,
        });
      }
      for (let i = 0; i < room.childrens; i++) {
        ageColumns.push({
          type: "child",
          age: room.childrenAges[i],
          position: i + 1,
          label: `Enfant ${
            ageColumns.filter((c) => c.type === "child").length + 1
          }`,
        });
      }
      for (let i = 0; i < room.babies; i++) {
        ageColumns.push({
          type: "baby",
          age: room.babiesAges[i],
          position: i + 1,
          label: `Bébé ${
            ageColumns.filter((c) => c.type === "baby").length + 1
          }`,
        });
      }
    });
  }

  return (
    <div className="mt-6 space-y-4">
      <h3 className="text-lg font-semibold">
        Résultats de recherche ({results.count} hôtel
        {results.count > 1 ? "s" : ""})
      </h3>

      {results.data.map((hotel) => {
        // Récupérer toutes les combinaisons
        const allCombinations =
          hotel.periods?.[0]?.purchaseDates?.[0]?.bestCombinations || [];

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
                            handleCombinationSelection(hotel.id, comboIndex)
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
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse bg-white">
                          <thead>
                            <tr className="bg-gray-100">
                              <th className="border p-3 text-left font-semibold">
                                Chambres
                              </th>
                              {ageColumns.map((column, index) => (
                                <th
                                  key={index}
                                  className="border p-3 text-center font-semibold"
                                >
                                  {column.label}
                                </th>
                              ))}
                              <th className="border p-3 text-center font-bold">
                                TOTAL
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {combination.rooms.map((room, roomIndex) => {
                              let rowTotal = 0;

                              return (
                                <tr
                                  key={roomIndex}
                                  className="hover:bg-gray-50"
                                >
                                  <td className="border p-3 font-medium">
                                    {room.roomName}
                                    {room.capacity && (
                                      <span className="ml-2 text-sm text-gray-500">
                                        (Capacité: {room.capacity})
                                      </span>
                                    )}
                                  </td>
                                  {ageColumns.map((column, colIndex) => {
                                    const averagePricePerNight =
                                      getAveragePriceForPerson(
                                        combination.nightlyBreakdown,
                                        column
                                      );
                                    const totalPrice =
                                      averagePricePerNight * totalNights;
                                    rowTotal += totalPrice;

                                    return (
                                      <td
                                        key={colIndex}
                                        className="border p-3 text-center"
                                      >
                                        {averagePricePerNight > 0 ? (
                                          <span>
                                            {averagePricePerNight.toFixed(2)}€ ×{" "}
                                            {totalNights} ={" "}
                                            {totalNights * averagePricePerNight}
                                            €
                                          </span>
                                        ) : (
                                          <span className="text-gray-400">
                                            -
                                          </span>
                                        )}
                                      </td>
                                    );
                                  })}
                                  <td className="border p-3 text-center font-semibold">
                                    {rowTotal}€
                                  </td>
                                </tr>
                              );
                            })}
                            {/* Ligne de total de la combinaison */}
                            <tr className="bg-gray-100 font-bold border-t-2 border-gray-400">
                              <td
                                className="border p-3"
                                colSpan={ageColumns.length + 1}
                              >
                                TOTAL COMBINAISON {comboIndex + 1}
                              </td>
                              <td className="border p-3 text-center text-lg text-blue-600">
                                {combination.totalPrice}€
                              </td>
                            </tr>
                          </tbody>
                        </table>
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
