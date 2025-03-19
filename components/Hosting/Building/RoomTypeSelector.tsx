"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import { RoomTypeFormData } from "@/types/hosting";
import axios from "axios";
import RoomTypeCard from "../RoomTypeCard";
import { roomBuildingsNotificationAtom } from "@/atoms/hostings";
import { useAtom } from "jotai";
import LabelBlock from "@/components/Form/LabelBlock";

interface RoomTypeSelectorProps {
  buildingId: string;
  hostingId: string;
}

export default function RoomTypeSelector({
  buildingId,
  hostingId,
}: RoomTypeSelectorProps) {
  const [_, setRoomBuildingsNotification] = useAtom(
    roomBuildingsNotificationAtom
  );
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roomTypes, setRoomTypes] = useState<RoomTypeFormData[]>([]);

  // On stocke la valeur des inputs comme des chaînes de caractères.
  // Clé : roomTypeId, Valeur : string (ex. "0", "2", "", etc.)
  const [selectedRoomTypes, setSelectedRoomTypes] = useState<{
    [roomTypeId: string]: string;
  }>({});

  const fetchRoomTypes = async () => {
    try {
      const response = await axios.get(
        `/api/hostings/roomType?hostingId=${hostingId}`
      );
      setRoomTypes(response.data);
    } catch (error: any) {
      toast({
        title: "Erreur lors du chargement des types de chambres",
        description: error.message,
        status: "error",
      });
    }
  };

  const fetchBuildingRoomTypes = async () => {
    try {
      const response = await axios.get(
        `/api/hostings/buildings/roomTypes?buildingId=${buildingId}&hostingId=${hostingId}`
      );
      // Transforme le tableau en objet { [id]: "nombre sous forme de chaîne" }
      const initialSelected: { [roomTypeId: string]: string } = {};
      response.data.forEach(
        (item: { id: string; numberOfRoomsAllocatedBuilding: number }) => {
          // On convertit en string pour la cohérence
          initialSelected[item.id] = String(
            item.numberOfRoomsAllocatedBuilding || ""
          );
        }
      );
      setSelectedRoomTypes(initialSelected);
    } catch (error: any) {
      toast({
        title: "Erreur lors du chargement des types de chambres",
        description: error.message,
        status: "error",
      });
      console.error(error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRoomTypes();
      fetchBuildingRoomTypes();
    }
  }, [isOpen, buildingId, hostingId]);

  /**
   * Ajoute ou retire un type de chambre de la sélection.
   */
  const handleToggleRoomType = (roomTypeId: string) => {
    setSelectedRoomTypes((prev) => {
      if (roomTypeId in prev) {
        // Si déjà sélectionné, on le retire
        const { [roomTypeId]: _, ...rest } = prev;
        return rest;
      } else {
        // Sinon, on l'ajoute avec une valeur vide par défaut
        return { ...prev, [roomTypeId]: "" };
      }
    });
  };

  /**
   * Met à jour la valeur de l'input (sous forme de string) pour un type de chambre donné.
   */
  const handleInputChange = (roomTypeId: string, value: string) => {
    setSelectedRoomTypes((prev) => {
      if (roomTypeId in prev) {
        return { ...prev, [roomTypeId]: value };
      }
      // S'il n'est pas déjà dans l'objet, on ne fait rien ou on l'ajoute
      return { ...prev, [roomTypeId]: value };
    });
  };

  /**
   * Sauvegarde : convertit la chaîne en nombre et envoie à l'API.
   */
  const handleSave = async () => {
    setLoading(true);
    try {
      // On transforme l'objet { id: string } en tableau d'objets { id, numberOfRoomsAllocatedBuilding }.
      // On convertit chaque string en nombre (ou 0 si vide ou invalide).
      const roomTypeIds = Object.entries(selectedRoomTypes).map(
        ([id, strVal]) => {
          const numberOfRoomsAllocatedBuilding = parseInt(strVal, 10) || 0;
          return {
            id,
            numberOfRoomsAllocatedBuilding,
          };
        }
      );
      await axios.post("/api/hostings/buildings/roomTypes", {
        buildingId,
        roomTypeIds,
      });

      toast({
        title: "Types de chambres assignés avec succès",
        status: "success",
      });
      setIsOpen(false);
      setRoomBuildingsNotification(true);
    } catch (error: any) {
      toast({
        title: "Erreur lors de l'assignation des types de chambres",
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button type="button" onClick={() => setIsOpen(true)} className="mt-4">
        Sélectionner les types de chambres
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Sélectionner les types de chambres"
        classNames={{
          content: "max-w-5xl",
          modal: "z-[60]",
        }}
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Sélectionnez les types de chambres disponibles dans ce bâtiment :
          </p>

          <div className="max-h-[60vh] overflow-y-auto space-y-4">
            {roomTypes.length === 0 ? (
              <p className="text-sm italic text-gray-500">
                Aucun type de chambre disponible pour cet hébergement.
              </p>
            ) : (
              roomTypes.map((roomType) => {
                const isSelected = roomType.id in selectedRoomTypes;

                const regularBed =
                  roomType?.regularBeds && roomType.regularBeds.length > 0
                    ? {
                        bedType: roomType.regularBeds[0].bedType || "",
                        bedCount: roomType.regularBeds[0].bedCount || 0,
                        persons: roomType.regularBeds[0].persons || 0,
                      }
                    : null;

                const extraBed =
                  roomType?.extraBeds && roomType.extraBeds.length > 0
                    ? {
                        bedType: roomType.extraBeds[0].bedType || "",
                        bedCount: roomType.extraBeds[0].bedCount || 0,
                        persons: roomType.extraBeds[0].persons || 0,
                      }
                    : null;

                return (
                  <div
                    key={roomType.id}
                    className={`relative cursor-pointer transition-all ${
                      isSelected ? "ring-2 ring-primary" : "hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center justify-end gap-2">
                      <div
                        className="absolute top-2 left-2 z-20"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleRoomType(roomType.id || "");
                          }}
                          className="h-5 w-5"
                        />
                      </div>
                      {isSelected && (
                        <div className="flex items-center gap-2">
                          <LabelBlock
                            label="Nombre de chambres dans ce bâtiment"
                            className={{
                              label: "bg-secondary after:bg-secondary",
                            }}
                          >
                            <input
                              type="number"
                              // On affiche la valeur telle quelle (string) ou une chaîne vide
                              value={selectedRoomTypes[roomType.id] || ""}
                              className="w-24"
                              onChange={(e) => {
                                e.stopPropagation(); // évite le toggle du checkbox
                                handleInputChange(
                                  roomType.id || "",
                                  e.target.value
                                );
                              }}
                            />
                          </LabelBlock>
                        </div>
                      )}
                    </div>
                    <RoomTypeCard
                      id={roomType.id || ""}
                      name={roomType.name || ""}
                      type={roomType.type || ""}
                      photo={roomType.photo as string | null}
                      numberOfRooms={roomType.numberOfRoomsAllocated || 0}
                      regularBed={regularBed}
                      extraBed={extraBed}
                      options={roomType?.equipementOptionValues?.map(
                        (option) => ({
                          label: option.name,
                          value: option.value,
                        })
                      )}
                    />
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsOpen(false)}
            >
              Annuler
            </Button>
            <Button type="button" onClick={handleSave} disabled={loading}>
              {loading ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
