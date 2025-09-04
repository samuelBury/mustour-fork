import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import UnifiedRoomPricingForm from "@/components/Hosting/pricing/UnifiedRoomPricingForm";
import { useRoomPricing } from "@/hooks/useRoomPricing";
import { PricingType } from "@prisma/client";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { Room, RoomPricingFormData } from "@/types/hostingPricing";
import BlockTitle from "@/components/BlockTitle";
import { Package, ShoppingCart, Building } from "lucide-react";
import { pricingTypeLabels } from "@/types/hosting";
import { formatDate } from "@/utils/date";

interface AllotmentPricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: {
    type: "single" | "bulk";
    roomIds: string[];
  };
  allotmentIndex: number;
  subPeriodIndex: number;
  priceDateIndex?: number;
  rooms: Room[];
  subPeriodStartDate: Date;
  subPeriodEndDate: Date;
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
  priceDateIndex = 0,
  rooms,
  subPeriodStartDate,
  subPeriodEndDate,
  availableRooms,
}) => {
  const {
    hostingId,
    periodId,
    subPeriodId,
    periodName,
    periodStartDate,
    periodEndDate,
    handleUpdateRoomPricing,
  } = useAllotmentContext();
  const [isSaving, setIsSaving] = useState(false);
  const formRef = React.useRef<{ submit: () => void }>(null);

  // Utiliser le hook seulement pour les age types et les fonctions utilitaires
  const { ageTypes, organizeAgeTypes } = useRoomPricing({
    hostingId,
    periodId,
    subPeriodId,
    pricingType: PricingType.ALLOTMENT,
  });

  // Construire roomsPricing à partir des données du modal/contexte
  const roomsPricingData = React.useMemo(() => {
    // Ne rien retourner tant que ageTypes n'est pas chargé
    if (!ageTypes || ageTypes.length === 0) {
      return [];
    }

    return mode.roomIds.map((roomId) => {
      // Maintenant on reçoit directement les rooms, pas besoin de chercher dans priceDates
      const roomData = rooms.find((r) => r.roomTypeId === roomId);

      console.log("roomId cherché:", roomId);
      console.log("rooms reçues directement:", rooms);
      console.log("roomData trouvée:", roomData);
      if (roomData?.ageTypePrices) {
        console.log("ageTypePrices dans roomData:", roomData.ageTypePrices);
      }

      const adultBaseType = ageTypes.find((at) => at.baseType === "adulte");

      const defaultAgeTypePrices = [
        {
          ageTypeId: adultBaseType?.id,
          price: 0,
          position: 1,
        },
        {
          ageTypeId: adultBaseType?.id,
          price: 0,
          position: 2,
        },
      ];

      // Si on a des données existantes avec des ageTypePrices valides, les utiliser
      if (roomData?.ageTypePrices && roomData.ageTypePrices.length > 0) {
        return {
          roomId: roomId,
          basePrice: roomData.basePrice ?? roomData.price ?? 0,
          minimumPrice: roomData.minimumPrice ?? 0,
          ageTypePrices: roomData.ageTypePrices,
        };
      }

      // Sinon, utiliser les defaults (maintenant avec de vrais IDs)
      return {
        roomId: roomId,
        basePrice: roomData?.basePrice ?? roomData?.price ?? 0,
        minimumPrice: roomData?.minimumPrice ?? 0,
        ageTypePrices: defaultAgeTypePrices,
      };
    });
  }, [mode.roomIds, rooms, ageTypes, availableRooms]);

  // Préparer les données initiales pour le formulaire
  const initialData = React.useMemo(() => {
    return {
      hostingId: hostingId || "",
      periodId: periodId || undefined,
      subPeriodId: subPeriodId || undefined,
      pricingType: "ALLOTMENT" as const,
      roomsPricing: roomsPricingData, // Utiliser les données construites
    };
  }, [hostingId, periodId, subPeriodId, roomsPricingData]);
  console.log("initialData", initialData);
  const selectedRooms = React.useMemo(() => {
    return availableRooms.filter((room) => mode.roomIds.includes(room.id));
  }, [availableRooms, mode.roomIds]);

  const handleSave = async (formData: RoomPricingFormData) => {
    setIsSaving(true);

    try {
      console.log("formData", formData);

      if (handleUpdateRoomPricing && formData.roomsPricing) {
        const validRoomsPricing = formData.roomsPricing
          .filter((rp) => rp.roomId && typeof rp.basePrice === "number")
          .map((rp) => ({
            roomId: rp.roomId,
            basePrice: rp.basePrice || 0,
            minimumPrice: rp.minimumPrice || 0,
            ageTypePrices: (rp.ageTypePrices || [])
              .map((atp) => ({
                id: atp.id || "",
                ageTypeId: atp.ageTypeId || "",
                price: atp.price || 0,
                position: atp.position || 1,
              }))
              .filter((atp) => atp.ageTypeId),
          }));

        handleUpdateRoomPricing(
          allotmentIndex,
          subPeriodIndex,
          priceDateIndex,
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

  const triggerSubmit = () => {
    formRef.current?.submit();
  };

  const modalTitle =
    mode.type === "single" && selectedRooms.length > 0
      ? `Tarification - ${selectedRooms[0].name}`
      : `Tarification groupée - ${selectedRooms.length} chambres`;

  // Vérifier qu'on a bien les données nécessaires
  if (
    !ageTypes ||
    ageTypes.length === 0 ||
    !mode.roomIds ||
    mode.roomIds.length === 0
  ) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Chargement...">
        <div className="text-center py-8">
          <p className="text-gray-500">Chargement des données...</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      classNames={{ content: "max-w-6xl" }}
    >
      <BlockTitle
        title={modalTitle}
        icon={<Building className="w-5 h-5" />}
        color="#1B4965"
        defaultFolded={false}
        forceCanBeFolded={false}
        rightElementOutside={
          <div className="flex gap-2 text-sm ml-4 text-gray-600">
            <div className="flex items-center gap-2">
              <span className="text-lg">📅</span>
              <span className="font-medium">Période : {periodName}</span>
              {periodStartDate && periodEndDate && (
                <span>
                  ({formatDate(periodStartDate)} - {formatDate(periodEndDate)})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">
                Mode : {pricingTypeLabels[PricingType.ALLOTMENT]}
              </span>
            </div>
          </div>
        }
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
              <div className="p-3 bg-gray-50 rounded-lg mb-4">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Période d'allotement :</span>{" "}
                  {formatDate(subPeriodStartDate)} -{" "}
                  {formatDate(subPeriodEndDate)}
                </p>
              </div>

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

              <UnifiedRoomPricingForm
                mode={{ type: mode.type, roomIds: mode.roomIds }}
                ageTypes={ageTypes}
                initialData={initialData}
                onSubmit={handleSave}
                organizeAgeTypes={organizeAgeTypes}
                formRef={formRef}
              />
            </>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="button"
              onClick={triggerSubmit}
              disabled={isSaving || selectedRooms.length === 0}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
            >
              {isSaving ? "Sauvegarde..." : "Appliquer la tarification"}
            </Button>
          </div>
        </div>
      </BlockTitle>
    </Modal>
  );
};

export default AllotmentPricingModal;
