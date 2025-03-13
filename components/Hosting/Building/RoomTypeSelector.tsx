"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import { RoomTypeFormData } from "@/types/hosting";
import axios from "axios";
import RoomTypeCard from "../RoomTypeCard";

interface RoomTypeSelectorProps {
  buildingId: string;
  hostingId: string;
}

export default function RoomTypeSelector({
  buildingId,
  hostingId,
}: RoomTypeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roomTypes, setRoomTypes] = useState<RoomTypeFormData[]>([]);
  const [selectedRoomTypeIds, setSelectedRoomTypeIds] = useState<string[]>([]);

  const fetchRoomTypes = async () => {
    try {
      const response = await axios.get(
        `/api/hostings/roomType?hostingId=${hostingId}`
      );
      setRoomTypes(response.data);
    } catch (error) {
      toast({
        title: "Erreur lors du chargement des types de chambres",
        description: error.message,
        status: "error",
      });
      console.error(error);
    }
  };

  const fetchBuildingRoomTypes = async () => {
    try {
      const response = await axios.get(
        `/api/hostings/buildings/roomTypes?buildingId=${buildingId}`
      );
      const selectedIds = response.data.map((item: any) => item.roomTypeId);
      setSelectedRoomTypeIds(selectedIds);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRoomTypes();
      fetchBuildingRoomTypes();
    }
  }, [isOpen, buildingId, hostingId]);

  const handleToggleRoomType = (roomTypeId: string) => {
    setSelectedRoomTypeIds((prev) => {
      if (prev.includes(roomTypeId)) {
        return prev.filter((id) => id !== roomTypeId);
      } else {
        return [...prev, roomTypeId];
      }
    });
  };

  // Gestionnaire d'événement pour la case à cocher avec stopPropagation
  const handleCheckboxChange = (e: React.MouseEvent, roomTypeId: string) => {
    e.stopPropagation(); // Empêche la propagation au div parent
    handleToggleRoomType(roomTypeId);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.post("/api/hostings/buildings/roomTypes", {
        buildingId,
        roomTypeIds: selectedRoomTypeIds,
      });
      toast({
        title: "Types de chambres assignés avec succès",
        status: "success",
      });
      setIsOpen(false);
    } catch (error) {
      toast({
        title: "Erreur lors de l'assignation des types de chambres",
        status: "error",
      });
      console.error(error);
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
            Sélectionnez les types de chambres disponibles dans ce bâtiment:
          </p>

          <div className="max-h-[60vh] overflow-y-auto space-y-4">
            {roomTypes.length === 0 ? (
              <p className="text-sm italic text-gray-500">
                Aucun type de chambre disponible pour cet hébergement.
              </p>
            ) : (
              roomTypes.map((roomType) => {
                const isSelected = selectedRoomTypeIds.includes(
                  roomType.id || ""
                );

                // Préparation des données pour RoomTypeCard
                const regularBed =
                  roomType?.regularBeds && roomType?.regularBeds?.length > 0
                    ? {
                        bedType: roomType.regularBeds[0].bedType || "",
                        bedCount: roomType.regularBeds[0].bedCount || 0,
                        persons: roomType.regularBeds[0].persons || 0,
                      }
                    : null;

                const extraBed =
                  roomType?.extraBeds && roomType?.extraBeds?.length > 0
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
                    onClick={() => handleToggleRoomType(roomType.id || "")}
                  >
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
                    <RoomTypeCard
                      id={roomType.id || ""}
                      name={roomType.name || ""}
                      type={roomType.type || ""}
                      photo={roomType.photo as string | null}
                      numberOfRooms={roomType.numberOfRooms || 0}
                      regularBed={regularBed}
                      extraBed={extraBed}
                      options={roomType?.equipementOptionValues?.map(
                        (option) => ({
                          label: option.name,
                          value: option.value,
                        })
                      )}
                      withInteraction={false}
                      onEdit={() => {}} // Fonctions vides car non utilisées ici
                      onDelete={() => {}}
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
