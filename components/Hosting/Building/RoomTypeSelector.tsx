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

  /**
   * Objet qui stocke la valeur saisie pour chaque type de chambre.
   * Clé : roomTypeId, Valeur : string (p.ex. "0", "2", "")
   */
  const [selectedRoomTypes, setSelectedRoomTypes] = useState<{
    [roomTypeId: string]: string;
  }>({});

  /**
   * Objet qui stocke un éventuel message d'erreur pour chaque type de chambre.
   * Clé : roomTypeId, Valeur : message d'erreur (string).
   */
  const [errors, setErrors] = useState<{ [roomTypeId: string]: string }>({});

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

  const handleToggleRoomType = (roomTypeId: string) => {
    setSelectedRoomTypes((prev) => {
      if (roomTypeId in prev) {
        // Retire le type de chambre s'il était sélectionné
        const { [roomTypeId]: _, ...rest } = prev;
        return rest;
      } else {
        // Sinon, on l'ajoute avec une valeur vide par défaut
        return { ...prev, [roomTypeId]: "" };
      }
    });

    // Retire également l'erreur associée si on le désélectionne
    setErrors((prevErrors) => {
      const { [roomTypeId]: _, ...rest } = prevErrors;
      return rest;
    });
  };

  /**
   * Vérifie si la valeur saisie est supérieure au nombre de chambres disponibles,
   * et met à jour l'état `errors` en conséquence.
   */
  const validateInput = (roomTypeId: string, newValue: string) => {
    const numericValue = parseInt(newValue, 10);
    const roomType = roomTypes.find((rt) => rt.id === roomTypeId);

    // Si la chaîne est vide ou parseInt renvoie NaN, numericValue sera NaN => isNaN(numericValue) = true
    // On ne met pas d'erreur dans ce cas (l'utilisateur est en train d'effacer par ex.)
    if (!roomType || isNaN(numericValue)) {
      setErrors((prev) => {
        const { [roomTypeId]: _, ...rest } = prev;
        return rest;
      });
      return;
    }

    // Vérifie la limite
    if (numericValue > (roomType.numberOfRoomsAllocated || 0)) {
      setErrors((prev) => ({
        ...prev,
        [roomTypeId]: `Le nombre de chambres saisies (${numericValue}) ne peut pas dépasser le nombre disponible (${roomType.numberOfRoomsAllocated}).`,
      }));
    } else {
      // Pas d'erreur => on retire la clé s'il y en avait une
      setErrors((prev) => {
        const { [roomTypeId]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  /**
   * Met à jour la valeur de l'input pour un type de chambre donné (sous forme de string)
   * et déclenche la validation.
   */
  const handleInputChange = (roomTypeId: string, value: string) => {
    setSelectedRoomTypes((prev) => ({
      ...prev,
      [roomTypeId]: value,
    }));
    validateInput(roomTypeId, value);
  };

  /**
   * Sauvegarde : convertit la chaîne en nombre et envoie à l'API.
   * Empêche la soumission s'il existe au moins une erreur dans `errors`.
   */
  const handleSave = async () => {
    // Vérifier s'il reste des erreurs
    if (Object.keys(errors).length > 0) {
      toast({
        title:
          "Veuillez corriger les erreurs avant de soumettre le formulaire.",
        status: "error",
      });
      return;
    }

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
          content: "max-w-7xl",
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
                const currentValue = selectedRoomTypes[roomType.id] || "";

                const regularBed =
                  roomType?.regularBeds && roomType.regularBeds.length > 0
                    ? {
                        bedType: roomType.regularBeds[0].bedType || "",
                        bedCount: roomType.regularBeds[0].bedCount || 0,
                        adultCount: roomType.regularBeds[0].adultCount || 0,
                        childCount: roomType.regularBeds[0].childCount || 0,
                      }
                    : null;

                const extraBed =
                  roomType?.extraBeds && roomType.extraBeds.length > 0
                    ? {
                        bedType: roomType.extraBeds[0].bedType || "",
                        bedCount: roomType.extraBeds[0].bedCount || 0,
                        adultCount: roomType.extraBeds[0].adultCount || 0,
                        childCount: roomType.extraBeds[0].childCount || 0,
                      }
                    : null;

                return (
                  <div
                    key={roomType.id}
                    className={`relative cursor-pointer transition-all ${
                      isSelected ? "ring-2 ring-primary" : "hover:shadow-md"
                    }`}
                    onClick={() => {
                      // Pour éviter que cliquer sur le card supprime la sélection
                      // lorsqu'on tape dans l'input, on doit stopper la propagation
                      // dans l'input. On le fait dans l'input "onChange".
                      handleToggleRoomType(roomType.id || "");
                    }}
                  >
                    <div className="flex items-center justify-end gap-2">
                      {/* Checkbox */}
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

                      {/* Input + message d'erreur (si sélectionné) */}
                      {isSelected && (
                        <div className="flex flex-col items-start gap-1">
                          {/* Affichage du message d'erreur, s'il existe */}
                          {errors[roomType.id] && (
                            <p className="text-sm text-red-500">
                              {errors[roomType.id]}
                            </p>
                          )}

                          <LabelBlock
                            label="Nombre de chambres dans ce bâtiment"
                            className={{
                              label: "bg-secondary after:bg-secondary",
                            }}
                          >
                            <input
                              type="number"
                              value={currentValue}
                              className="w-24"
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                e.stopPropagation(); // empêche le toggle de la checkbox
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

                    {/* Carte d'aperçu du Room Type */}
                    <RoomTypeCard
                      id={roomType.id || ""}
                      name={roomType.name || ""}
                      type={roomType.type || ""}
                      photo={roomType.photo as string | null}
                      regularBed={regularBed}
                      totalRooms={roomType.totalRooms}
                      allocatedRooms={roomType.numberOfRoomsAllocated}
                      leftRoomsToAssign={roomType.leftRoomsToAssign}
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
            <Button
              className="disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || Object.keys(errors).length > 0}
              type="button"
              onClick={handleSave}
            >
              {loading ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
