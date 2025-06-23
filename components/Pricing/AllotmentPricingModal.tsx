import React from "react";
import { X } from "lucide-react";
import Button from "@/components/Button";
import { AllotmentData } from "@/types/hostingPricing";

interface AllotmentPricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  allotment: AllotmentData;
  allotmentIndex: number;
  subPeriod: {
    startDate: Date;
    endDate: Date;
    rooms: Array<{
      roomTypeId: string;
      quantity: number;
      price: number;
    }>;
  };
  subPeriodIndex: number;
  // Les mêmes props que pour la tarification normale
  rooms: any[];
  ageTypes: any[];
  control: any;
  roomsPricing: any[];
  initializeRoomPricing: (roomId: string) => void;
  updateBasePrice: (roomId: string, price: number) => void;
  updateMinimumPrice: (roomId: string, price: number) => void;
  addAgeType: (roomIndex: number, ageTypeId?: string) => void;
  removeAgeType: (roomIndex: number, ageTypeIndex: number) => void;
  updateAgeTypePrice: (
    roomIndex: number,
    ageTypeIndex: number,
    price: number
  ) => void;
  getAgeTypeLabel: (
    ageType: any,
    roomPricing: any,
    currentIndex: number
  ) => string | null;
  organizeAgeTypes: (roomPricing: any) => any;
  onSave: () => void;
}

const AllotmentPricingModal: React.FC<AllotmentPricingModalProps> = ({
  isOpen,
  onClose,
  allotment,
  allotmentIndex,
  subPeriod,
  subPeriodIndex,
  rooms,
  ageTypes,
  control,
  roomsPricing,
  initializeRoomPricing,
  updateBasePrice,
  updateMinimumPrice,
  addAgeType,
  removeAgeType,
  updateAgeTypePrice,
  getAgeTypeLabel,
  organizeAgeTypes,
  onSave,
}) => {
  if (!isOpen) return null;

  // Filtrer uniquement les chambres qui ont été allouées dans cette sous-période
  const allottedRoomIds = new Set(
    subPeriod.rooms.filter((r) => r.quantity > 0).map((r) => r.roomTypeId)
  );

  const allottedRooms = rooms.filter((room) => allottedRoomIds.has(room.id));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-bold">
            Tarification -{" "}
            {allotment.companyName || `Allotement ${allotmentIndex + 1}`} -
            Période {subPeriodIndex + 1}
          </h2>
          <Button
            type="button"
            variant="transparent"
            size="sm"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            {allottedRooms.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Aucune chambre n'a été allouée pour cette période. Veuillez
                d'abord définir les quantités allouées.
              </p>
            ) : (
              allottedRooms.map((room) => {
                const roomPricing = roomsPricing.find(
                  (rp) => rp.roomId === room.id
                );
                const isInitialized = !!roomPricing;
                const roomIndex = roomsPricing.findIndex(
                  (rp) => rp.roomId === room.id
                );

                return (
                  <div key={room.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold">
                        Chambre {room.name} ({room.adults || 0} adulte
                        {(room.adults || 0) > 1 ? "s" : ""},{" "}
                        {room.children || 0} enfant
                        {(room.children || 0) > 1 ? "s" : ""})
                      </h3>
                      {!isInitialized && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => initializeRoomPricing(room.id)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          Configurer
                        </Button>
                      )}
                    </div>

                    {isInitialized && roomPricing && (
                      <div className="space-y-4">
                        <p className="text-sm text-gray-600">
                          Utilisez le même système de tarification que pour les
                          autres modalités
                        </p>
                        {/* Ici, on affichera la même interface de tarification */}
                        <div className="bg-gray-50 p-4 rounded">
                          <p className="text-center text-gray-500">
                            Interface de tarification (même composant que
                            achat/vente)
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="button"
            onClick={() => {
              onSave();
              onClose();
            }}
            className="bg-green-600 hover:bg-green-700"
          >
            Appliquer la tarification
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AllotmentPricingModal;
