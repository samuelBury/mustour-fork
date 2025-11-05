import React, { useMemo } from "react";
import { ArrowLeft, Package, Building, ShoppingCart } from "lucide-react";
import Button from "@/components/Button";
import RoomAvailabilityForm from "@/components/Hosting/availability/RoomAvailabilityForm";
import { PricingRoomsList } from "./PricingRoomsList";
import type {
  RoomPricing,
  RoomType,
  PricingFormProps,
} from "@/types/hostingPricing";
import type {
  RoomAvailabilityWithRoom,
  RoomAvailabilityFormData,
} from "@/types/hosting";
import type { PricingType } from "@prisma/client";
import { formatDate } from "@/utils/date";

interface DateBasedPricingViewProps {
  // Configuration de base
  activePricingDate: {
    dateId: string;
    date: string;
  };
  onBackToDates: () => void;
  mode: "purchase" | "allotment" | "sale";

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
      backButtonLabel: "Retour aux dates",
      roomSelectionTitle: "Sélection des chambres pour cette date",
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

    if (mode === "sale") {
      return {
        ...baseConfig,
        icon: ShoppingCart,
        title: `Tarifs de vente du ${formattedDate}`,
        subtitle: "Configurez les prix de vente pour cette date",
        roomSelectionSubtitle:
          "Définissez les prix de vente pour les chambres disponibles",
        emptyMessage: "Aucune chambre disponible pour cette date de vente",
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
                // Nettoyer les dbIds pour SALE afin de forcer la création de nouvelles entrées
                // (évite de réutiliser les dbIds PURCHASE pour des entrées SALE)
                availabilities: availabilityData.availabilities.map((av) => {
                  // Pour SALE, limiter max à la quantity PURCHASE
                  let maxQuantity = av.totalRooms;

                  if (pricingType === "SALE" && availabilitiesByType) {
                    const purchaseAvailability = availabilitiesByType.find(
                      (a) => a.roomTypeId === av.roomTypeId && a.pricingType === "PURCHASE"
                    );
                    if (purchaseAvailability) {
                      maxQuantity = Math.min(av.totalRooms, purchaseAvailability.quantity);
                    }
                  }

                  return {
                    ...av,
                    dbId: pricingType === "SALE" ? undefined : av.dbId,
                    totalRooms: maxQuantity, // Override avec le max calculé
                  };
                }),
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
