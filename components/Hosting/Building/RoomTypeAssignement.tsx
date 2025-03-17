"use client";

import RoomTypeCard from "@/components/Hosting/RoomTypeCard";
import { RoomTypeFormData } from "@/types/hosting";
import useSWR from "swr";
import BlockTitle from "@/components/BlockTitle";
import { useEffect, useState, useMemo } from "react";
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
  }, [roomBuildingsNotification, setRoomBuildingsNotification, mutate]);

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

    // Retourner la liste triée sans doublons
    return [...new Set(corridorSpecificRooms)].sort((a, b) => a - b);
  };

  // Créer un effet pour synchroniser les assignations avec les chambres disponibles
  useEffect(() => {
    const validRoomNumbers = generateRoomNumbers();
    const assignments =
      getValues(`floors.${floorIndex}.roomTypeAssignments`) || [];
    let hasInvalidAssignments = false;

    // Rechercher seulement, sans modifier (pour éviter de perturber l'interface)
    assignments.forEach((assignment) => {
      if (!validRoomNumbers.includes(assignment.roomNumber)) {
        hasInvalidAssignments = true;
      }
    });
  }, [JSON.stringify(watchedCorridors)]); // Utiliser JSON.stringify pour détecter les changements internes

  // Mémoriser les numéros de chambres pour éviter les recalculs inutiles
  const roomNumbers = useMemo(
    () => generateRoomNumbers(),
    [JSON.stringify(watchedCorridors)]
  );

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

  // Fonction pour basculer l'affichage des détails du type de chambre
  const toggleRoomTypeDetails = (roomTypeId: string) => {
    setExpandedRoomType(expandedRoomType === roomTypeId ? null : roomTypeId);
  };

  // Fonction pour basculer l'affichage du sélecteur de chambres
  const toggleRoomSelector = (roomTypeId: string) => {
    setShowSelector((prev) => ({
      ...prev,
      [roomTypeId]: !prev[roomTypeId],
    }));
  };

  // Fonction pour gérer la sélection d'un numéro de chambre pour un type spécifique
  const handleRoomSelection = (roomNumber: number, roomTypeId: string) => {
    // Vérifier si cette chambre est déjà assignée à ce type
    const assignmentIndex = fields.findIndex(
      (f) => f.roomNumber === roomNumber && f.roomTypeId === roomTypeId
    );

    if (assignmentIndex >= 0) {
      // La chambre est déjà assignée à ce type, donc supprimer l'assignation
      remove(assignmentIndex);
    } else {
      // La chambre est assignée à un autre type, vérifier et supprimer cette assignation
      const otherTypeAssignmentIndex = fields.findIndex(
        (f) => f.roomNumber === roomNumber
      );

      if (otherTypeAssignmentIndex >= 0) {
        remove(otherTypeAssignmentIndex);
      }

      // Ajouter une nouvelle assignation pour ce type
      append({
        roomNumber,
        roomTypeId,
      });
    }
  };

  if (error) return <div className="text-red-500">Erreur de chargement</div>;
  if (!roomTypesData) return <div className="text-gray-400">Chargement...</div>;

  return (
    <div className="mt-4">
      <h2 className="text-xl font-bold mb-4">Types de Chambres</h2>

      {roomTypesData?.map((roomType: RoomTypeFormData) => {
        // Calculer les chambres déjà assignées à ce type
        const assignedRooms = fields
          .filter((f) => f.roomTypeId === roomType.id)
          .map((f) => f.roomNumber)
          .sort((a, b) => a - b);

        // Filtrer pour ne considérer que les chambres valides
        const validAssignedRooms = assignedRooms.filter((roomNum) =>
          roomNumbers.includes(roomNum)
        );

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
                    <span>{validAssignedRooms.length} chambres</span>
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
          </div>
        );
      })}
    </div>
  );
};

export default RoomTypeAssignement;
