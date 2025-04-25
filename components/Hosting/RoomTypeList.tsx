"use client";

import { useState } from "react";
import { Bed, Plus } from "lucide-react";
import Button from "@/components/Button";
import { PricingSubPeriodFormData } from "@/types/hostingPricingPeriod";
import { Modal } from "@/components/ui/Modal";

interface RoomType {
  id: string;
  name: string;
  type?: string;
  capacity?: number;
  adults?: number;
  children?: number;
  photo?: string;
  price?: number;
}

interface RoomTypeListProps {
  subPeriod: PricingSubPeriodFormData;
  roomTypes: RoomType[];
  isLoading: boolean;
}

export default function RoomTypeList({
  subPeriod,
  roomTypes = [],
  isLoading = false,
}: RoomTypeListProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);

  const formatPeriodType = (type: string): string => {
    const typeMapping: Record<string, string> = {
      weekdays: "Jours de semaine (lundi à vendredi)",
      weekend: "Week-end (samedi, dimanche)",
      weekly: "Hebdomadaire (tarif par semaine)",
      monthly: "Mensuel (tarif mensuel)",
    };
    return typeMapping[type] || type;
  };

  const openModal = (room: RoomType) => {
    setSelectedRoom(room);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedRoom(null);
  };

  return (
    <div className="mt-4">
      <div className="text-lg font-semibold mb-3">
        Types de chambres disponibles pour{" "}
        {formatPeriodType(subPeriod.periodType)}
      </div>

      {isLoading ? (
        <div className="py-4 text-center">
          Chargement des types de chambre...
        </div>
      ) : roomTypes.length === 0 ? (
        <div className="bg-gray-50 p-4 rounded-md text-center">
          <p className="text-gray-500">
            Aucun type de chambre défini pour cet hébergement
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roomTypes.map((room) => (
            <div
              key={room.id}
              className="border rounded-md p-4 bg-white flex justify-between items-center"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Bed className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium">{room.name}</h3>
                  <div className="text-sm text-gray-500">
                    {room.type}{" "}
                    {room.capacity && <span>• Capacité: {room.capacity}</span>}
                    {room.adults && room.children && (
                      <span>
                        • {room.adults} adulte(s), {room.children} enfant(s)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Button
                variant="outline"
                className="text-blue-600 border-blue-600"
                onClick={() => openModal(room)}
              >
                <Plus className="w-4 h-4 mr-1" /> Tarifs
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={selectedRoom ? `Tarification pour ${selectedRoom.name}` : ""}
      >
        <div className="py-6 text-center text-gray-500">
          Fonctionnalité de tarification à venir dans la prochaine étape.
        </div>
      </Modal>
    </div>
  );
}
