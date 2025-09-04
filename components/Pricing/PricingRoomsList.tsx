import React from "react";
import { CheckSquare, Square } from "lucide-react";
import Button from "@/components/Button";
import RoomCard from "@/components/RoomCard/RoomCard";
import UnifiedRoomPricingForm from "./UnifiedRoomPricingForm";
import type { Control, UseFormSetValue } from "react-hook-form";
import type {
  RoomPricingFormData,
  RoomPricing,
  AgeTypeFormData,
  RoomType,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";
import type { RoomAvailabilityWithRoom } from "@/types/hosting";

interface PricingFormProps {
  ageTypes: AgeTypeFormData[];
  roomsPricing: RoomPricing[];
  control: Control<RoomPricingFormData>;
  setValue: UseFormSetValue<RoomPricingFormData>;
  actions: {
    updateBasePrice: (roomId: string, price: number) => void;
    updateMinimumPrice: (roomId: string, price: number) => void;
    addAgeType: (roomIndex: number, ageTypeId?: string) => void;
    removeAgeType: (roomIndex: number, ageTypeIndex: number) => void;
    updateAgeTypePrice: (
      roomIndex: number,
      ageTypeIndex: number,
      price: number
    ) => void;
  };
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string | null;
  getAgeTypePosition: (
    ageTypeId: string,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => number;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

interface PricingRoomsListProps {
  filteredRooms: RoomType[];
  selectedRoomIds: string[];
  roomsPricing: RoomPricing[];
  availabilitiesByType?: RoomAvailabilityWithRoom[];
  showBulkPricing: boolean;

  // Actions
  onSelectAll: () => void;
  onRoomSelection: (roomId: string) => void;
  onBulkInitialize: () => void;
  onShowAvailabilityForm: () => void;
  onPricingClick: (roomId: string) => void;
  onSave: () => void;
  onShowBulkPricing: (show: boolean) => void;
  isSaving: boolean;

  // Props pour le formulaire de pricing
  pricingFormProps: PricingFormProps;

  // Message personnalisé quand vide
  emptyMessage?: string;
}

/**
 * Composant réutilisable pour afficher la liste des chambres avec tarification
 * Utilisé par PURCHASE et SALE modes
 */
export const PricingRoomsList: React.FC<PricingRoomsListProps> = ({
  filteredRooms,
  selectedRoomIds,
  roomsPricing,
  availabilitiesByType,
  showBulkPricing,
  onSelectAll,
  onRoomSelection,
  onBulkInitialize,
  onShowAvailabilityForm,
  onPricingClick,
  onSave,
  onShowBulkPricing,
  isSaving,
  pricingFormProps,
  emptyMessage = "Aucune chambre sélectionnée",
}) => {
  const hasSelectedRooms = selectedRoomIds.length > 0;
  const allRoomsSelected = selectedRoomIds.length === filteredRooms.length;

  return (
    <>
      {/* Header avec actions */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600">
            {filteredRooms.length} chambre{filteredRooms.length > 1 ? "s" : ""}{" "}
            disponible{filteredRooms.length > 1 ? "s" : ""}
          </div>
          {hasSelectedRooms && (
            <div className="text-sm font-medium text-blue-600">
              {selectedRoomIds.length} sélectionnée
              {selectedRoomIds.length > 1 ? "s" : ""}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          {filteredRooms.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSelectAll}
              className="flex items-center gap-2"
            >
              {allRoomsSelected ? (
                <>
                  <CheckSquare className="w-4 h-4" />
                  Tout désélectionner
                </>
              ) : (
                <>
                  <Square className="w-4 h-4" />
                  Tout sélectionner
                </>
              )}
            </Button>
          )}

          {hasSelectedRooms && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onBulkInitialize}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Tarifs groupés ({selectedRoomIds.length})
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onShowAvailabilityForm}
          >
            Modifier la sélection
          </Button>

          {roomsPricing.length > 0 && (
            <Button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
            >
              {isSaving ? "Sauvegarde..." : "Sauvegarder"}
            </Button>
          )}
        </div>
      </div>

      {/* Liste des chambres ou configuration groupée */}
      {showBulkPricing && hasSelectedRooms ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-semibold text-blue-900">
                Configuration groupée des tarifs
              </h3>
              <p className="text-sm text-blue-700 mt-1">
                Appliquer les mêmes tarifs à {selectedRoomIds.length} chambre
                {selectedRoomIds.length > 1 ? "s" : ""}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onShowBulkPricing(false)}
            >
              Vue individuelle
            </Button>
          </div>

          <UnifiedRoomPricingForm
            {...pricingFormProps}
            mode={{ type: "bulk", roomIds: selectedRoomIds }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredRooms.map((room) => {
            const availability = availabilitiesByType?.find(
              (a) => a.roomTypeId === room.id
            );
            const maxQuantity = availability?.quantity || 0;
            const isSelected = selectedRoomIds.includes(room.id);

            return (
              <RoomCard
                key={room.id}
                room={{
                  ...room,
                  roomTypeId: room.id,
                  quantity: availability?.quantity || 0,
                }}
                maxQuantity={maxQuantity}
                onSelectionChange={onRoomSelection}
                onPricingClick={onPricingClick}
                isSelected={isSelected}
              />
            );
          })}
        </div>
      )}

      {filteredRooms.length === 0 && (
        <div className="text-center py-8 text-gray-500">{emptyMessage}</div>
      )}
    </>
  );
};
