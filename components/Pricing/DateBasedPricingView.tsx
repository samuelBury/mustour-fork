import React from 'react';
import { Calendar, ArrowLeft, Package, Building } from 'lucide-react';
import Button from '@/components/Button';
import RoomAvailabilityForm from '@/components/Hosting/availability/RoomAvailabilityForm';
import { PricingRoomsList } from './PricingRoomsList';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { 
  PricingDate,
  RoomPricingFormData, 
  RoomPricing, 
  AgeTypeFormData,
  RoomType,
  OrganizedAgeTypes
} from '@/types/hostingPricing';
import type { 
  RoomAvailabilityWithRoom, 
  RoomAvailabilityFormData 
} from '@/types/hosting';
import type { PricingType } from '@prisma/client';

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
    updateAgeTypePrice: (roomIndex: number, ageTypeIndex: number, price: number) => void;
  };
  getAgeTypeLabel: (ageType: AgeTypeFormData, roomPricing: RoomPricing, currentIndex: number) => string | null;
  getAgeTypePosition: (ageTypeId: string, roomPricing: RoomPricing, currentIndex: number) => number;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
}

interface DateBasedPricingViewProps {
  // Date active
  activePricingDate: PricingDate;
  onBackToDates: () => void;
  mode: 'purchase' | 'allotment';
  
  // Disponibilités
  showAvailabilityForm: boolean;
  hasAvailabilities: boolean;
  availabilityData: RoomAvailabilityFormData | null;
  periodId?: string;
  subPeriodId?: string;
  pricingType: PricingType;
  onAvailabilitySuccess: () => void;
  onShowAvailabilityForm: (show: boolean) => void;
  
  // Chambres et tarification
  filteredRooms: RoomType[];
  selectedRoomIds: string[];
  roomsPricing: RoomPricing[];
  availabilitiesByType?: RoomAvailabilityWithRoom[];
  
  // Actions
  onSelectAll: () => void;
  onRoomSelection: (roomId: string) => void;
  onBulkInitialize: () => void;
  onPricingClick: (roomId: string) => void;
  onSave: () => void;
  isSaving: boolean;
  
  // Pricing form props
  showBulkPricing: boolean;
  onShowBulkPricing: (show: boolean) => void;
  pricingFormProps: PricingFormProps;
}

/**
 * Vue de tarification basée sur une date spécifique
 * Gère l'affichage des chambres et la configuration des prix pour PURCHASE et ALLOTMENT
 */
const DateBasedPricingView: React.FC<DateBasedPricingViewProps> = ({
  activePricingDate,
  onBackToDates,
  mode,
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
  onSave,
  isSaving,
  showBulkPricing,
  onShowBulkPricing,
  pricingFormProps,
}) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  // Configuration selon le mode
  const config = {
    purchase: {
      icon: Package,
      title: `Tranche d'achat du ${formatDate(activePricingDate.date)}`,
      subtitle: "Configurez les chambres et tarifs pour cette date d'achat spécifique",
      backButtonLabel: "Retour aux tranches",
      roomSelectionTitle: "Sélection des chambres pour cette tranche",
      roomSelectionSubtitle: "Définissez les chambres et quantités disponibles pour cette date d'achat",
      emptyMessage: "Aucune chambre sélectionnée pour cette tranche d'achat",
    },
    allotment: {
      icon: Building,
      title: `Tranche d'allotement du ${formatDate(activePricingDate.date)}`,
      subtitle: "Configurez les chambres et tarifs pour cette date d'allotement spécifique",
      backButtonLabel: "Retour aux tranches",
      roomSelectionTitle: "Sélection des chambres pour cette tranche",
      roomSelectionSubtitle: "Définissez les chambres et quantités disponibles pour cette date d'allotement",
      emptyMessage: "Aucune chambre sélectionnée pour cette tranche d'allotement",
    },
  };

  const currentConfig = config[mode];
  const Icon = currentConfig.icon;

  return (
    <>
      {/* Header avec date active et bouton retour */}
      <div className="bg-blue-50 rounded-lg p-4 mb-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-blue-700" />
          <div>
            <h3 className="font-semibold text-blue-900">
              {currentConfig.title}
            </h3>
            <p className="text-sm text-blue-700 mt-1">
              {currentConfig.subtitle}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onBackToDates}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          {currentConfig.backButtonLabel}
        </Button>
      </div>

      {/* Sélection des chambres ou affichage de la liste */}
      {showAvailabilityForm || !hasAvailabilities ? (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {currentConfig.roomSelectionTitle}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {currentConfig.roomSelectionSubtitle}
            </p>
          </div>

          {availabilityData && (
            <RoomAvailabilityForm
              periodId={periodId}
              subPeriodId={subPeriodId}
              initialData={{
                ...availabilityData,
                pricingType,
              }}
              onSuccess={onAvailabilitySuccess}
              onCancel={
                hasAvailabilities
                  ? () => onShowAvailabilityForm(false)
                  : undefined
              }
            />
          )}
        </div>
      ) : (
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
          onSave={onSave}
          onShowBulkPricing={onShowBulkPricing}
          isSaving={isSaving}
          pricingFormProps={pricingFormProps}
          emptyMessage={currentConfig.emptyMessage}
        />
      )}
    </>
  );
};

export default DateBasedPricingView;