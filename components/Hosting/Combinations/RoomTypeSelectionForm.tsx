"use client";

import { useState } from "react";
import Button from "@/components/Button";
import { RoomTypeFormData } from "@/types/hosting";
import { AgeTypeBasic } from "@/types/hosting-age-types";
import { toast } from "@/components/ui/use-toast";
import Input from "@/components/Form/Input";
type RoomTypeSelectionFormProps = {
  hostingId: string;
  roomTypes: RoomTypeFormData[];
  selectedAgeTypes: AgeTypeBasic[];
  selectedCounts: Record<string, number>;
  onSubmit: (selectedRoomTypeIds: string[]) => void;
  onBack: () => void;
  onToggle: (roomTypeId: string) => void;
  isLoading: boolean;
  selectedRoomTypeIds: string[];
};

const RoomTypeSelectionForm = ({
  hostingId,
  roomTypes,
  selectedAgeTypes,
  selectedCounts,
  onToggle,
  onSubmit,
  onBack,
  isLoading,
  selectedRoomTypeIds,
}: RoomTypeSelectionFormProps) => {
  // Récapitule le nombre total de personnes sélectionnées
  const totalPeople = Object.values(selectedCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  // Récapitule le nombre d'adultes, enfants et bébés
  const adultTypes = selectedAgeTypes.filter((type) => type.minAge >= 18);
  const childTypes = selectedAgeTypes.filter(
    (type) => type.minAge < 18 && type.minAge > 2
  );
  const infantTypes = selectedAgeTypes.filter((type) => type.maxAge <= 2);

  const adultCount = adultTypes.reduce(
    (sum, type) => sum + (selectedCounts[type.id] || 0),
    0
  );
  const childCount = childTypes.reduce(
    (sum, type) => sum + (selectedCounts[type.id] || 0),
    0
  );
  const infantCount = infantTypes.reduce(
    (sum, type) => sum + (selectedCounts[type.id] || 0),
    0
  );

  const handleSubmit = () => {
    console.log(selectedRoomTypeIds.length);
    // if (selectedRoomTypeIds.length === 0) {
    //   toast({
    //     title: "Sélection requise",
    //     description: "Veuillez sélectionner au moins un type de chambre.",
    //     status: "error",
    //   });
    //   return;
    // }

    onSubmit(selectedRoomTypeIds);
  };

  // Fonction pour déterminer si un type de chambre est compatible avec la sélection
  const isCompatible = (roomType: RoomTypeFormData): boolean => {
    // Par défaut, une chambre est compatible si sa capacité totale est suffisante
    const capacity = roomType.maxOccupancy || 0;
    return capacity >= totalPeople;
  };

  // Fonction pour afficher un message expliquant pourquoi un type de chambre est incompatible
  const getCompatibilityMessage = (roomType: RoomTypeFormData): string => {
    const capacity = roomType.maxOccupancy || 0;
    if (capacity < totalPeople) {
      return `Capacité insuffisante (${capacity} vs ${totalPeople} personnes)`;
    }
    return "";
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">
        Sélectionner les types de chambres compatibles
      </h2>

      <div className="p-4 bg-blue-50 rounded-md mb-4">
        <h3 className="font-medium text-blue-700 mb-2">
          Récapitulatif de la sélection :
        </h3>
        <p className="text-blue-700">
          <span className="font-medium">Total :</span> {totalPeople} personnes (
          {adultCount} adultes, {childCount} enfants, {infantCount} bébés)
        </p>
        <ul className="mt-2 list-disc pl-5 text-blue-700">
          {selectedAgeTypes.map((ageType) => (
            <li key={ageType.id} className="mb-1">
              {ageType.label}: {selectedCounts[ageType.id] || 0}
              {ageType.outsideParentRoom && (
                <span className="ml-2 text-orange-600">
                  En dehors de la chambre des parents
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {roomTypes.length === 0 ? (
        <div className="p-4 bg-gray-50 rounded-md">
          <p className="text-gray-600">
            Aucun type de chambre n'est disponible pour cet hébergement.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {roomTypes.map((roomType) => {
            const compatible = isCompatible(roomType);
            const compatibilityMessage = getCompatibilityMessage(roomType);

            return (
              <div
                key={roomType.id}
                className={`p-4 border rounded-md ${
                  selectedRoomTypeIds.includes(roomType.id)
                    ? "border-blue-500 bg-blue-50"
                    : compatible
                    ? "border-gray-200 hover:border-blue-300"
                    : "border-gray-200 bg-gray-50 opacity-70"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <Input
                      type="checkbox"
                      id={`room-${roomType.id}`}
                      checked={selectedRoomTypeIds.includes(roomType.id)}
                      onChange={() => onToggle(roomType.id)}
                      disabled={!compatible}
                      className="h-4 w-4 mt-1"
                    />
                  </div>
                  <div className="flex-grow">
                    <label
                      htmlFor={`room-${roomType.id}`}
                      className="font-medium block cursor-pointer"
                    >
                      {roomType.name}
                    </label>

                    <div className="flex flex-wrap gap-2 mt-2 text-sm">
                      <span className="bg-gray-100 px-2 py-1 rounded">
                        {roomType.maxOccupancy} personnes max
                      </span>
                      {roomType.adults !== undefined && (
                        <span className="bg-gray-100 px-2 py-1 rounded">
                          {roomType.adults} adultes
                        </span>
                      )}
                      {roomType.children !== undefined && (
                        <span className="bg-gray-100 px-2 py-1 rounded">
                          {roomType.children} enfants
                        </span>
                      )}
                      {roomType.infants !== undefined && (
                        <span className="bg-gray-100 px-2 py-1 rounded">
                          {roomType.infants} bébés
                        </span>
                      )}
                    </div>

                    {compatibilityMessage && (
                      <div className="mt-2 text-red-500 text-sm">
                        {compatibilityMessage}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex justify-end gap-3 mt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isLoading}
        >
          Retour
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={selectedRoomTypeIds.length === 0 || isLoading}
        >
          Valider
        </Button>
      </div>
    </div>
  );
};

export default RoomTypeSelectionForm;
