import React from "react";
import { FieldErrors, UseFormHandleSubmit, Control, UseFormSetValue } from "react-hook-form";
import { PricingRoomsList } from "@/components/Pricing/PricingRoomsList";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import { 
  RoomPricingFormData, 
  RoomPricing, 
  AgeTypeFormData, 
  RoomType,
  OrganizedAgeTypes
} from "@/types/hostingPricing";
import { PricingType } from "@prisma/client";
import { 
  pricingTypeLabels, 
  RoomAvailabilityFormData,
  RoomAvailabilityWithRoom 
} from "@/types/hosting";

interface PricingContentProps {
  showAvailabilityForm: boolean;
  hasAvailabilities: boolean;
  availabilityData: RoomAvailabilityFormData | null;
  periodId: string | undefined;
  subPeriodId: string | undefined;
  pricingType: PricingType;
  onAvailabilitySuccess: () => Promise<void>;
  onShowAvailabilityForm: (show: boolean) => void;
  filteredRooms: RoomType[];
  selectedRoomIds: string[];
  roomsPricing: RoomPricing[];
  availabilitiesByType: RoomAvailabilityWithRoom[] | undefined;
  onSelectAll: () => void;
  onRoomSelection: (roomId: string) => void;
  onBulkInitialize: () => void;
  onPricingClick: (roomId: string) => void;
  handleSubmit: UseFormHandleSubmit<RoomPricingFormData>;
  onSave: (data: RoomPricingFormData) => Promise<void>;
  handleFormError: (errors: FieldErrors<RoomPricingFormData>) => void;
  isSaving: boolean;
  showBulkPricing: boolean;
  onShowBulkPricing: (show: boolean) => void;
  pricingFormProps: {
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
  };
  readOnlyAvailabilities?: boolean;
}

const PricingContent: React.FC<PricingContentProps> = ({
  showAvailabilityForm,
  hasAvailabilities,
  availabilityData,
  periodId,
  subPeriodId,
  pricingType,
  onAvailabilitySuccess,
  onShowAvailabilityForm,
  filteredRooms,
  selectedRoomIds,
  roomsPricing,
  availabilitiesByType,
  onSelectAll,
  onRoomSelection,
  onBulkInitialize,
  onPricingClick,
  handleSubmit,
  onSave,
  handleFormError,
  isSaving,
  showBulkPricing,
  onShowBulkPricing,
  pricingFormProps,
  readOnlyAvailabilities = false,
}) => {
  // En mode lecture seule, on affiche directement la liste des chambres
  if (readOnlyAvailabilities && hasAvailabilities) {
    return (
      <PricingRoomsList
        filteredRooms={filteredRooms}
        selectedRoomIds={selectedRoomIds}
        roomsPricing={roomsPricing}
        availabilitiesByType={availabilitiesByType}
        showBulkPricing={showBulkPricing}
        onSelectAll={onSelectAll}
        onRoomSelection={onRoomSelection}
        onBulkInitialize={onBulkInitialize}
        onShowAvailabilityForm={() => {
          // Désactivé en mode lecture seule - ne rien faire
        }}
        onPricingClick={onPricingClick}
        onSave={handleSubmit(onSave, handleFormError)}
        onShowBulkPricing={onShowBulkPricing}
        isSaving={isSaving}
        pricingFormProps={pricingFormProps}
        emptyMessage={`Aucune chambre pour ${pricingTypeLabels[
          pricingType
        ].toLowerCase()}`}
      />
    );
  }
  
  if (showAvailabilityForm || !hasAvailabilities) {
    return (
      <div className="bg-gray-50 rounded-lg p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Sélection des chambres - {pricingTypeLabels[pricingType]}
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Sélectionnez les chambres et quantités disponibles
          </p>
        </div>
        {availabilityData && (
          <RoomAvailabilityForm
            periodId={periodId}
            subPeriodId={subPeriodId}
            initialData={{ ...availabilityData, pricingType }}
            onSuccess={onAvailabilitySuccess}
            onCancel={
              hasAvailabilities
                ? () => onShowAvailabilityForm(false)
                : undefined
            }
          />
        )}
      </div>
    );
  }

  return (
    <PricingRoomsList
      filteredRooms={filteredRooms}
      selectedRoomIds={selectedRoomIds}
      roomsPricing={roomsPricing}
      availabilitiesByType={availabilitiesByType}
      showBulkPricing={showBulkPricing}
      onSelectAll={onSelectAll}
      onRoomSelection={onRoomSelection}
      onBulkInitialize={onBulkInitialize}
      onShowAvailabilityForm={() => onShowAvailabilityForm(true)}
      onPricingClick={onPricingClick}
      onSave={handleSubmit(onSave, handleFormError)}
      onShowBulkPricing={onShowBulkPricing}
      isSaving={isSaving}
      pricingFormProps={pricingFormProps}
      emptyMessage={`Aucune chambre pour ${pricingTypeLabels[
        pricingType
      ].toLowerCase()}`}
    />
  );
};

export default PricingContent;