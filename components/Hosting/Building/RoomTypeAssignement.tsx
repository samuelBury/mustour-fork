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
  getAllBuildingsData: () => Building[];
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const RoomTypeAssignement = ({
  buildingId,
  hostingId,
  floorIndex,
  roomsCount,
  getAllBuildingsData,
}: RoomTypeAssignementProps) => {
  const [forceUpdate, setForceUpdate] = useState(0);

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

    // Après modification, forcer une mise à jour pour recalculer les totaux
    setForceUpdate((prev) => prev + 1);
  };

  const totalAssignmentsByRoomType = useMemo(() => {
    const assignmentsMap: { [key: string]: number } = {};
    const allBuildings = getAllBuildingsData();

    allBuildings.forEach((building) => {
      building.floors?.forEach((floor) => {
        floor.roomTypeAssignments?.forEach((assignment) => {
          const id = assignment.roomTypeId;
          assignmentsMap[id] = (assignmentsMap[id] || 0) + 1;
        });
      });
    });

    return assignmentsMap;
  }, [getAllBuildingsData, forceUpdate]); // forceUpdate ici si nécessaire

  if (error) return <div className="text-red-500">Erreur de chargement</div>;
  if (!roomTypesData) return <div className="text-gray-400">Chargement...</div>;

  return (
    <div className="mt-4 bg-secondary-200 rounded-md p-4 max-h-96 overflow-y-auto custom-scrollbar">
      <h2 className="text-xl font-bold mb-4">Types de Chambres</h2>

      {roomTypesData?.map((roomType: RoomTypeFormData) => {
        const totalAssignedCount =
          totalAssignmentsByRoomType[roomType.id || ""] || 0;
        const totalRoomsForType = roomType.numberOfRoomsAllocated || 0;
        const remainingRooms = Math.max(
          0,
          totalRoomsForType - totalAssignedCount
        );

        const assignedRooms = fields
          .filter((f) => f.roomTypeId === roomType.id)
          .map((f) => f.roomNumber)
          .sort((a, b) => a - b);

        const validAssignedRooms = assignedRooms.filter((roomNum) =>
          roomNumbers.includes(roomNum)
        );

        return (
          <div key={roomType.id} className="relative mb-6 transition-all">
            <BlockTitle
              classNames={{
                title: "text-white font-bold ",
                content: "p-4 bg-white rounded-md shadow-sm",
                titleContainer: "gap-[400px]",
              }}
              rightElement={
                <>
                  <div
                    className="flex cursor-pointer items-center gap-1"
                    onClick={() => toggleRoomSelector(roomType.id || "")}
                  >
                    <span className="bg-gray-100 px-2 py-1 rounded-full text-sm font-medium">
                      {validAssignedRooms.length} chambres
                    </span>
                    <button
                      type="button"
                      className="bg-primary text-white p-1 rounded-md hover:bg-primary/90 transition-colors"
                    >
                      {showSelector[roomType.id || ""] ? "▲" : "▼"}
                    </button>
                  </div>
                  {showSelector[roomType.id || ""] && (
                    <div className="absolute z-10 top-0 bg-white rounded-md border border-gray-300 shadow-lg mt-14 w-40">
                      <div className="flex flex-col">
                        <div className="p-2 bg-gray-600 text-white font-medium text-center rounded-t-md">
                          N° Chambre
                        </div>
                        <div className="max-h-60 overflow-y-auto custom-scrollbar">
                          {roomNumbers.map((num) => {
                            const isAssigned = isRoomAssigned(num);
                            const isAssignedToThisType =
                              getAssignedRoomType(num) === roomType.id;
                            const isAssignedToOther =
                              isAssigned && !isAssignedToThisType;

                            return (
                              <div
                                key={`room-${num}`}
                                className={`flex items-center justify-between px-4 py-2 
                            ${isAssignedToThisType ? "bg-blue-50" : ""} 
                            ${
                              isAssignedToOther
                                ? "opacity-50"
                                : "hover:bg-gray-50"
                            } 
                            cursor-pointer border-b border-gray-200 last:border-b-0`}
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
                                  className="h-4 w-4 cursor-pointer accent-primary"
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
                </>
              }
              outside
              title={roomType.name}
            >
              <RoomTypeCard
                key={roomType.id}
                id={roomType.id || ""}
                name={roomType.name || ""}
                type={roomType.type || ""}
                photo={roomType.photo as string | null}
                leftRoomsToAssign={remainingRooms}
                totalRooms={roomType.totalRooms || 0}
                allocatedRooms={roomType.numberOfRoomsAllocatedBuilding || 0}
                options={roomType?.equipementOptionValues?.map((option) => ({
                  label: option.name,
                  value: option.value,
                }))}
              />
            </BlockTitle>
          </div>
        );
      })}
    </div>
  );
};

export default RoomTypeAssignement;
