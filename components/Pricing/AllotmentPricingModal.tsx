import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import UnifiedRoomPricingForm from "./UnifiedRoomPricingForm";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { PricingType } from "@prisma/client";
import { useAllotmentContext } from "@/contexts/AllotmentContext";

interface AllotmentPricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: {
    type: "single" | "bulk";
    roomIds: string[];
  };
  allotmentIndex: number;
  subPeriodIndex: number;
  subPeriod: {
    startDate: Date;
    endDate: Date;
    selectedRoomIds: string[];
    rooms: Array<{
      roomTypeId: string;
      quantity: number;
      price: number;
      basePrice?: number;
      minimumPrice?: number;
      ageTypePrices?: Array<{
        ageTypeId: string;
        price: number;
        position: number;
      }>;
      isPricingDefined?: boolean;
    }>;
  };
  availableRooms: Array<{
    id: string;
    name: string;
    totalRooms: number;
  }>;
}

const AllotmentPricingModal: React.FC<AllotmentPricingModalProps> = ({
  isOpen,
  onClose,
  mode,
  allotmentIndex,
  subPeriodIndex,
  subPeriod,
  availableRooms,
}) => {
  const { hostingId, periodId, subPeriodId, handleUpdateRoomPricing } =
    useAllotmentContext();
  const [isSaving, setIsSaving] = useState(false);

  // Utiliser le hook de pricing existant
  const {
    ageTypes,
    roomsPricing,
    control,
    setValue,
    getValues,
    updateBasePrice,
    updateMinimumPrice,
    addAgeType,
    removeAgeType,
    updateAgeTypePrice,
    getAgeTypeLabel,
    organizeAgeTypes,
    initializeRoomPricing,
  } = useRoomPricing(hostingId, periodId, subPeriodId, PricingType.ALLOTMENT);

  // Filtrer les chambres selon le mode
  const selectedRooms = React.useMemo(() => {
    if (!mode.roomIds || mode.roomIds.length === 0) {
      return [];
    }
    return availableRooms.filter((room) => mode.roomIds.includes(room.id));
  }, [availableRooms, mode.roomIds]);

  // Récupérer ou créer les données de pricing pour les chambres sélectionnées
  const effectiveRoomsPricing = React.useMemo(() => {
    if (
      !mode.roomIds ||
      mode.roomIds.length === 0 ||
      !ageTypes ||
      ageTypes.length === 0
    ) {
      return [];
    }

    // Pour chaque chambre sélectionnée, récupérer le pricing existant ou créer un nouveau
    return mode.roomIds.map((roomId) => {
      // Chercher d'abord dans roomsPricing
      const existingPricing = roomsPricing.find((rp) => rp.roomId === roomId);
      if (existingPricing) {
        return existingPricing;
      }

      // Chercher dans subPeriod.rooms
      const roomData = subPeriod.rooms.find((r) => r.roomTypeId === roomId);
      if (roomData && roomData.isPricingDefined) {
        // Construire le pricing à partir des données du subPeriod
        return {
          roomId: roomData.roomTypeId,
          basePrice: roomData.basePrice || roomData.price || 0,
          minimumPrice: roomData.minimumPrice || 0,
          ageTypePrices: roomData.ageTypePrices || [],
        };
      }

      // Si aucune donnée n'existe, créer une structure par défaut
      const adultType =
        ageTypes.find((at) => at.baseType === "adulte") || ageTypes[0];
      const defaultAgeTypePrices = adultType
        ? adultType.baseType === "adulte"
          ? [
              { ageTypeId: adultType.id, price: 0, position: 1 },
              { ageTypeId: adultType.id, price: 0, position: 2 },
            ]
          : [{ ageTypeId: adultType.id, price: 0, position: 1 }]
        : [];

      return {
        roomId,
        basePrice: 0,
        minimumPrice: 0,
        ageTypePrices: defaultAgeTypePrices,
      };
    });
  }, [mode.roomIds, roomsPricing, subPeriod.rooms, ageTypes]);

  // Initialiser les chambres qui n'existent pas encore dans le hook
  // React.useEffect(() => {
  //   if (!isOpen) return;

  //   mode.roomIds.forEach((roomId) => {
  //     const exists = roomsPricing.find((rp) => rp.roomId === roomId);
  //     if (!exists && initializeRoomPricing) {
  //       initializeRoomPricing(roomId);
  //     }
  //   });
  // }, [isOpen, mode.roomIds, roomsPricing, initializeRoomPricing]);

  const handleSave = async () => {
    setIsSaving(true);

    try {
      const pricingData = getValues();

      console.log("pricingData", pricingData);

      if (handleUpdateRoomPricing && pricingData.roomsPricing) {
        const validRoomsPricing = pricingData.roomsPricing
          .filter(
            (rp) =>
              rp.roomId &&
              typeof rp.basePrice === "number" &&
              typeof rp.minimumPrice === "number"
          )
          .map((rp) => ({
            roomId: rp.roomId,
            basePrice: rp.basePrice || 0,
            minimumPrice: rp.minimumPrice || 0,
            ageTypePrices: (rp.ageTypePrices || [])
              .map((atp) => ({
                ageTypeId: atp.ageTypeId || "",
                price: atp.price || 0,
                position: atp.position || 1,
              }))
              .filter((atp) => atp.ageTypeId),
          }));

        handleUpdateRoomPricing(
          allotmentIndex,
          subPeriodIndex,
          validRoomsPricing
        );
      }

      onClose();
    } catch (error) {
      console.error("Error saving pricing:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const modalTitle =
    mode.type === "single" && selectedRooms.length > 0
      ? `Tarification - ${selectedRooms[0].name}`
      : `Tarification groupée - ${selectedRooms.length} chambres`;

  // Si pas de données, ne pas afficher le modal
  if (!ageTypes || ageTypes.length === 0) {
    return null;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      classNames={{
        content: "max-w-4xl",
      }}
    >
      <div className="space-y-6">
        {selectedRooms.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">
              Aucune chambre trouvée pour la tarification.
            </p>
          </div>
        ) : (
          <>
            {mode.type === "bulk" && selectedRooms.length > 1 && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">
                  Chambres sélectionnées pour la tarification groupée :
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRooms.map((room) => (
                    <span
                      key={room.id}
                      className="px-3 py-1 bg-white rounded-full text-sm"
                    >
                      {room.name}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-blue-700 mt-2">
                  Les tarifs définis s'appliqueront à toutes ces chambres
                </p>
              </div>
            )}

            {/* Utiliser directement UnifiedRoomPricingForm avec les bonnes données */}
            <UnifiedRoomPricingForm
              mode={{ type: mode.type, roomIds: mode.roomIds }}
              ageTypes={ageTypes}
              roomsPricing={effectiveRoomsPricing}
              control={control}
              setValue={setValue}
              actions={{
                updateBasePrice,
                updateMinimumPrice,
                addAgeType,
                removeAgeType,
                updateAgeTypePrice,
              }}
              getAgeTypeLabel={getAgeTypeLabel}
              organizeAgeTypes={organizeAgeTypes}
            />
          </>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving || selectedRooms.length === 0}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            {isSaving ? "Sauvegarde..." : "Appliquer la tarification"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default AllotmentPricingModal;
