"use client";

import RoomTypeCard from "@/components/Hosting/RoomTypeCard";
import { RoomTypeFormData } from "@/types/hosting";
import useSWR from "swr";
import BlockTitle from "@/components/BlockTitle";
import { useEffect, useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Building } from "@/types/building";
import { useAtom } from "jotai";
import { roomBuildingsNotificationAtom } from "@/atoms/hostings";

interface RoomTypeAssignementProps {
  buildingId: string;
  hostingId: string;
  floorIndex: number;
  roomsCount: number;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const RoomTypeAssignement = ({
  buildingId,
  hostingId,
  floorIndex,
  roomsCount,
}: RoomTypeAssignementProps) => {
  // Charger les données des types de chambres depuis l'API
  const [roomBuildingsNotification, setRoomBuildingsNotification] = useAtom(
    roomBuildingsNotificationAtom
  );
  const {
    data: roomTypesData,
    error,
    mutate,
  } = useSWR(
    `/api/hostings/buildings/roomTypes?buildingId=${buildingId}&hostingId=${hostingId}`,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  useEffect(() => {
    if (roomBuildingsNotification) {
      setRoomBuildingsNotification(false);
      mutate();
    }
  }, [roomBuildingsNotification]);

  // États pour gérer l'UI
  const [expandedRoomType, setExpandedRoomType] = useState<string | null>(null);
  const [showSelector, setShowSelector] = useState<{ [key: string]: boolean }>(
    {}
  );

  // Récupérer les informations des corridors depuis le formulaire
  const { control, getValues, watch } = useFormContext<Building>();
  const watchedCorridors = watch(`floors.${floorIndex}.corridors`);

  // Générer la liste complète des numéros de chambres en analysant les corridors
  const generateRoomNumbers = (): number[] => {
    // Chambres spécifiques des corridors
    const corridorSpecificRooms: number[] = [];

    if (watchedCorridors && watchedCorridors.length > 0) {
      watchedCorridors.forEach((corridor) => {
        corridor.corridorSides.forEach((side) => {
          const from = side.fromRoom || 0;
          const to = side.toRoom || 0;

          if (from <= 0 || to <= 0 || from > to) return;

          // Générer les numéros en fonction du type de corridor
          switch (side.type) {
            case "following": // Chambres en suivant
              for (let i = from; i <= to; i++) {
                corridorSpecificRooms.push(i);
              }
              break;
            case "even": // Chambres paires
              for (let i = from; i <= to; i++) {
                if (i % 2 === 0) corridorSpecificRooms.push(i);
              }
              break;
            case "odd": // Chambres impaires
              for (let i = from; i <= to; i++) {
                if (i % 2 !== 0) corridorSpecificRooms.push(i);
              }
              break;
          }
        });
      });
    }

    // Sinon, utiliser uniquement les chambres définies dans les corridors
    return [...corridorSpecificRooms]
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => a - b);
  };

  // Calculer les numéros de chambres disponibles
  const roomNumbers = generateRoomNumbers();

  // Configurer le field array pour les assignations de types de chambres
  const { fields, append, remove } = useFieldArray({
    control,
    name: `floors.${floorIndex}.roomTypeAssignments`,
  });

  // Vérifier si un numéro de chambre est déjà assigné à un type
  const isRoomAssigned = (roomNumber: number): boolean => {
    const assignments =
      getValues(`floors.${floorIndex}.roomTypeAssignments`) || [];
    return assignments.some(
      (assignment) => assignment.roomNumber === roomNumber
    );
  };

  // Obtenir le type de chambre assigné à un numéro spécifique
  const getAssignedRoomType = (roomNumber: number): string | null => {
    const assignments =
      getValues(`floors.${floorIndex}.roomTypeAssignments`) || [];
    const assignment = assignments.find((a) => a.roomNumber === roomNumber);
    return assignment ? assignment.roomTypeId : null;
  };

  // Gérer la sélection/désélection d'une chambre
  const handleRoomSelection = (roomNumber: number, roomTypeId: string) => {
    const assignments =
      getValues(`floors.${floorIndex}.roomTypeAssignments`) || [];
    const existingIndex = assignments.findIndex(
      (a) => a.roomNumber === roomNumber
    );

    if (existingIndex >= 0) {
      // Si la chambre est déjà assignée à ce type, la désélectionner
      if (assignments[existingIndex].roomTypeId === roomTypeId) {
        remove(existingIndex);
      } else {
        // Si déjà assignée à un autre type, ignorer
      }
    } else {
      // Ajouter une nouvelle assignation
      append({ roomNumber, roomTypeId });
    }
  };

  // Afficher/masquer le sélecteur de chambres pour un type spécifique
  const toggleRoomSelector = (roomTypeId: string) => {
    setShowSelector((prev) => ({
      ...prev,
      [roomTypeId]: !prev[roomTypeId],
    }));
  };

  // Afficher/masquer les détails du type de chambre
  const toggleRoomTypeDetails = (roomTypeId: string) => {
    setExpandedRoomType(expandedRoomType === roomTypeId ? null : roomTypeId);
  };

  console.log("roomTypesData", roomTypesData);

  if (error) {
    return (
      <div className="py-2 text-gray-500">
        Erreur lors du chargement des types de chambres.
      </div>
    );
  }

  if (!roomTypesData) {
    return (
      <div className="py-2 text-gray-500">
        Chargement des types de chambres...
      </div>
    );
  }

  if (roomTypesData.length === 0) {
    return (
      <div className="py-2 text-gray-500">
        Aucun type de chambre disponible pour cet hébergement.
      </div>
    );
  }

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold mb-4">
        Attribution des types de chambres
      </h3>

      {roomTypesData?.map((roomType: RoomTypeFormData) => {
        // Calculer les chambres déjà assignées à ce type
        const assignedRooms = fields
          .filter((f) => f.roomTypeId === roomType.id)
          .map((f) => f.roomNumber)
          .sort((a, b) => a - b);

        return (
          <div key={roomType.id} className="relative mb-4">
            <BlockTitle
              classNames={{
                title: "text-white font-bold",
                content: "p-4",
              }}
              rightElement={
                <div className="flex ml-4 items-center gap-2">
                  <div
                    className="flex cursor-pointer items-center gap-1"
                    onClick={() => toggleRoomSelector(roomType.id || "")}
                  >
                    <span>{assignedRooms.length} chambres</span>
                    <button
                      type="button"
                      className="bg-primary text-white p-1 rounded-md"
                    >
                      {showSelector[roomType.id || ""] ? "▲" : "▼"}
                    </button>
                  </div>
                  {showSelector[roomType.id || ""] && (
                    <div className="absolute z-10 top-0 bg-gray-100 rounded-md border border-gray-300 shadow-md mt-14 w-36">
                      <div className="flex flex-col">
                        <div className="p-2 bg-gray-500 text-white font-medium text-center">
                          N° Chambre
                        </div>
                        <div className="max-h-60 overflow-y-auto">
                          {roomNumbers.map((num) => {
                            const isAssigned = isRoomAssigned(num);
                            const isAssignedToThisType =
                              getAssignedRoomType(num) === roomType.id;
                            const isAssignedToOther =
                              isAssigned && !isAssignedToThisType;

                            return (
                              <div
                                key={`room-${num}`}
                                className={`flex items-center justify-between px-4 py-1 
                            ${isAssignedToThisType ? "bg-gray-300" : ""} 
                            ${
                              isAssignedToOther
                                ? "opacity-50"
                                : "hover:bg-gray-200"
                            } 
                            cursor-pointer border-b border-gray-200`}
                                onClick={() =>
                                  !isAssignedToOther &&
                                  handleRoomSelection(num, roomType.id || "")
                                }
                                title={
                                  isAssignedToOther
                                    ? "Cette chambre est déjà assignée à un autre type"
                                    : ""
                                }
                              >
                                <div className="font-medium mr-2">{num}</div>
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 cursor-pointer"
                                  checked={isAssignedToThisType}
                                  onChange={() => {}}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    !isAssignedToOther &&
                                      handleRoomSelection(
                                        num,
                                        roomType.id || ""
                                      );
                                  }}
                                  disabled={isAssignedToOther}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              }
              outside
              title={roomType.name}
            >
              {/* Affichage du RoomTypeCard si ce type est développé */}
              {expandedRoomType === roomType.id && (
                <RoomTypeCard
                  key={roomType.id}
                  id={roomType.id || ""}
                  name={roomType.name || ""}
                  type={roomType.type || ""}
                  photo={roomType.photo as string | null}
                  numberOfRooms={roomType.numberOfRooms || 0}
                  options={roomType?.equipementOptionValues?.map((option) => ({
                    label: option.name,
                    value: option.value,
                  }))}
                />
              )}

              {/* Bouton pour développer/réduire les détails */}
              <button
                type="button"
                onClick={() => toggleRoomTypeDetails(roomType.id || "")}
                className="mt-2 text-sm text-blue-600 underline"
              >
                {expandedRoomType === roomType.id
                  ? "Masquer les détails"
                  : "Voir les détails"}
              </button>
            </BlockTitle>

            {/* Sélecteur de chambres - style inspiré de l'image de référence */}
          </div>
        );
      })}
    </div>
  );
};

export default RoomTypeAssignement;
