import React, { useMemo } from "react";
import { ArrowLeft, Package, Building } from "lucide-react";
import Button from "@/components/Button";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import { PricingRoomsList } from "./PricingRoomsList";
import type { Control, UseFormSetValue } from "react-hook-form";
import type {
  RoomPricingFormData,
  RoomPricing,
  AgeTypeFormData,
  RoomType,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";
import type {
  RoomAvailabilityWithRoom,
  RoomAvailabilityFormData,
} from "@/types/hosting";
import type { PricingType } from "@prisma/client";
import { formatDate } from "@/utils/date";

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

interface DateBasedPricingViewProps {
  // Configuration de base
  activePricingDate: {
    dateId: string;
    date: string;
  };
  onBackToDates: () => void;
  mode: "purchase" | "allotment";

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

  // Configuration du formulaire
  showBulkPricing: boolean;
  onShowBulkPricing: (show: boolean) => void;
  pricingFormProps: PricingFormProps;
}

/**
 * Vue simplifiée pour la tarification basée sur une date
 * Composant de présentation pur sans logique métier
 */
const DateBasedPricingView: React.FC<DateBasedPricingViewProps> = (props) => {
  const {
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
  } = props;

  // Configuration UI mémorisée selon le mode et la date
  const config = useMemo(() => {
    const formattedDate = formatDate(new Date(activePricingDate.date));
    const baseConfig = {
      backButtonLabel: "Retour aux tranches",
      roomSelectionTitle: "Sélection des chambres pour cette tranche",
    };

    if (mode === "purchase") {
      return {
        ...baseConfig,
        icon: Package,
        title: `Tranche d'achat du ${formattedDate}`,
        subtitle: "Configurez les chambres et tarifs pour cette date d'achat",
        roomSelectionSubtitle:
          "Définissez les chambres et quantités pour cette date d'achat",
        emptyMessage: "Aucune chambre sélectionnée pour cette tranche d'achat",
      };
    }

    return {
      ...baseConfig,
      icon: Building,
      title: `Tranche d'allotement du ${formattedDate}`,
      subtitle:
        "Configurez les chambres et tarifs pour cette date d'allotement",
      roomSelectionSubtitle:
        "Définissez les chambres et quantités pour cette date d'allotement",
      emptyMessage:
        "Aucune chambre sélectionnée pour cette tranche d'allotement",
    };
  }, [mode, activePricingDate.date]);

  const Icon = config.icon;

  return (
    <>
      {/* Header avec date active et navigation */}
      <div className="bg-blue-50 rounded-lg p-4 mb-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-blue-700" />
          <div>
            <h3 className="font-semibold text-blue-900">{config.title}</h3>
            <p className="text-sm text-blue-700 mt-1">{config.subtitle}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onBackToDates}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          {config.backButtonLabel}
        </Button>
      </div>

      {/* Contenu principal: formulaire de disponibilité ou liste des chambres */}
      {showAvailabilityForm || !hasAvailabilities ? (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {config.roomSelectionTitle}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {config.roomSelectionSubtitle}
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
              pricingDateId={activePricingDate.dateId}
              pricingDate={activePricingDate.date}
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
          emptyMessage={config.emptyMessage}
        />
      )}
    </>
  );
};

export default DateBasedPricingView;
